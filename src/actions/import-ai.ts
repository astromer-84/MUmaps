"use server";

import { auth } from "@clerk/nextjs/server";
import { generateObject } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { eq, asc } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { listContacts } from "@/actions/contacts";
import { listSites } from "@/actions/sites";
import { getDb, importJobs, importItems } from "@/db";
import {
  addressesLooselyMatch,
  namesLooselyMatch,
  phonesLikelyMatch,
} from "@/lib/dedupe";

const extractionSchema = z.object({
  items: z.array(
    z.object({
      targetType: z.enum(["site", "contact", "material"]),
      confidence: z.number().min(0).max(1),
      site: z
        .object({
          name: z.string(),
          type: z
            .enum(["pit", "dump", "jobsite", "yard", "shop", "other"])
            .optional(),
          status: z.enum(["active", "inactive", "pending"]).optional(),
          address: z.string().optional(),
          notes: z.string().optional(),
          tags: z.array(z.string()).optional(),
        })
        .optional(),
      contact: z
        .object({
          company: z.string().optional(),
          name: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().optional(),
          role: z
            .enum(["trucking", "broker", "operator", "customer", "other"])
            .optional(),
          notes: z.string().optional(),
        })
        .optional(),
      material: z
        .object({
          siteName: z.string().optional(),
          materialName: z.string(),
          category: z
            .enum(["rock", "sand", "fill", "dump_fee", "other"])
            .optional(),
          price: z.string(),
          unit: z.enum(["ton", "yard", "load", "hour"]).optional(),
        })
        .optional(),
    })
  ),
});

function getModel() {
  const apiKey =
    process.env.AI_GATEWAY_API_KEY ?? process.env.OPENAI_API_KEY ?? "";
  if (!apiKey) return null;
  const baseURL =
    process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1";
  const openai = createOpenAI({ apiKey, baseURL });
  return openai("gpt-4o-mini");
}

export async function extractImportFromText(
  rawInput: string,
  sourceLabel: string
) {
  const { userId } = await auth();
  if (!userId) return { error: "Unauthorized" as const };

  const model = getModel();
  if (!model) {
    return { error: "missing_ai_key" as const };
  }

  const { object } = await generateObject({
    model,
    schema: extractionSchema,
    prompt: `You extract structured operations data for pits, dump sites, job sites, trucking contacts, and material prices from messy notes, emails, or spreadsheets pasted as text.

Rules:
- Emit separate items for each distinct site, contact, or material line.
- For materials, include siteName if the text ties a price to a specific location name; otherwise omit siteName.
- Use targetType "site" for locations, "contact" for people/companies/phone numbers, "material" for priced products.
- confidence: your confidence 0-1 for each row.
- Parse prices as strings like "18.50" or "35" without currency symbols when possible.

Text:
---
${rawInput.slice(0, 12000)}
---`,
  });

  const db = getDb();
  const [job] = await db
    .insert(importJobs)
    .values({
      method: "ai_paste",
      status: "reviewing",
      sourceLabel: sourceLabel.slice(0, 500),
      rawInput: rawInput.slice(0, 50000),
      createdByUserId: userId,
    })
    .returning({ id: importJobs.id });

  if (!job) return { error: "job_failed" as const };

  const rows: (typeof importItems.$inferInsert)[] = [];
  for (const it of object.items) {
    const proposed =
      it.targetType === "site"
        ? it.site
        : it.targetType === "contact"
          ? it.contact
          : it.material;
    rows.push({
      importJobId: job.id,
      targetType: it.targetType,
      proposedData: proposed ?? {},
      extractedFields: it as unknown as Record<string, unknown>,
      confidence: String(it.confidence),
      status: "pending",
      action: "create",
    });
  }

  if (rows.length) await db.insert(importItems).values(rows);

  const dupHints = await getDuplicateHintsForJob(job.id);

  return { jobId: job.id, count: rows.length, dupHints };
}

export async function getDuplicateHintsForJob(jobId: string) {
  const db = getDb();
  const items = await db
    .select()
    .from(importItems)
    .where(eq(importItems.importJobId, jobId));

  const existingSites = await listSites();
  const existingContacts = await listContacts();

  const hints: {
    itemId: string;
    matches: { kind: string; id: string; label: string }[];
  }[] = [];

  for (const row of items) {
    const matches: { kind: string; id: string; label: string }[] = [];
    if (row.targetType === "site") {
      const p = row.proposedData as {
        name?: string;
        address?: string;
      };
      for (const s of existingSites) {
        const nameHit = p.name && namesLooselyMatch(p.name, s.name);
        const addrHit =
          p.address &&
          s.address &&
          addressesLooselyMatch(p.address, s.address);
        if (nameHit || addrHit) {
          matches.push({
            kind: "site",
            id: s.id,
            label: `${s.name} — ${s.address}`,
          });
        }
      }
    }
    if (row.targetType === "contact") {
      const p = row.proposedData as {
        phone?: string;
        company?: string;
        name?: string;
      };
      for (const c of existingContacts) {
        const phoneHit =
          p.phone && c.phone && phonesLikelyMatch(p.phone, c.phone);
        const nameHit =
          (p.company &&
            c.company &&
            namesLooselyMatch(p.company, c.company)) ||
          (p.name && c.name && namesLooselyMatch(p.name, c.name));
        if (phoneHit || nameHit) {
          matches.push({
            kind: "contact",
            id: c.id,
            label: `${c.company ?? ""} ${c.name ?? ""} ${c.phone ?? ""}`.trim(),
          });
        }
      }
    }
    if (matches.length) hints.push({ itemId: row.id, matches });
  }

  return hints;
}

export async function startImportJobFromForm(formData: FormData) {
  const raw = String(formData.get("raw") ?? "");
  const label = String(formData.get("label") ?? "paste");
  const res = await extractImportFromText(raw, label);
  if ("error" in res) {
    const q =
      res.error === "missing_ai_key"
        ? "e=key"
        : res.error === "Unauthorized"
          ? "e=auth"
          : "e=fail";
    redirect(`/import?${q}`);
  }
  redirect(`/import/${res.jobId}`);
}

export async function getImportJob(id: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(importJobs)
    .where(eq(importJobs.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function listImportItemsForJob(jobId: string) {
  const db = getDb();
  return db
    .select()
    .from(importItems)
    .where(eq(importItems.importJobId, jobId))
    .orderBy(asc(importItems.id));
}
