"use server";

import { auth } from "@clerk/nextjs/server";
import { eq, desc, ilike, or, and, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, sites } from "@/db";
import { geocodeAddress } from "@/lib/geocode";
import { z } from "zod";

const siteSchema = z.object({
  name: z.string().min(1).max(256),
  type: z.enum([
    "pit",
    "dump",
    "jobsite",
    "yard",
    "shop",
    "other",
  ]),
  status: z.enum(["active", "inactive", "pending"]),
  address: z.string().max(2000).optional().default(""),
  notes: z.string().max(10000).optional().nullable(),
  tags: z.string().optional(),
});

export async function createSiteWithResult(formData: FormData) {
  const { userId } = await auth();
  if (!userId) return { error: "Unauthorized" as const };

  const raw = {
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? "other"),
    status: String(formData.get("status") ?? "active"),
    address: String(formData.get("address") ?? ""),
    notes: formData.get("notes") ? String(formData.get("notes")) : null,
    tags: String(formData.get("tags") ?? ""),
  };

  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors };
  }

  const tagList = parsed.data.tags
    ? parsed.data.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  let lat: number | null = null;
  let lng: number | null = null;
  if (parsed.data.address?.trim()) {
    const g = await geocodeAddress(parsed.data.address);
    if (g) {
      lat = g.lat;
      lng = g.lng;
    }
  }

  const db = getDb();
  const [row] = await db
    .insert(sites)
    .values({
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      address: parsed.data.address ?? "",
      notes: parsed.data.notes ?? null,
      tags: tagList,
      lat: lat ?? undefined,
      lng: lng ?? undefined,
    })
    .returning({ id: sites.id });

  revalidatePath("/sites");
  revalidatePath("/");
  return { success: true as const, id: row?.id };
}

export async function createSite(formData: FormData): Promise<void> {
  await createSiteWithResult(formData);
}

export async function updateSite(siteId: string, formData: FormData): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const raw = {
    name: String(formData.get("name") ?? ""),
    type: String(formData.get("type") ?? "other"),
    status: String(formData.get("status") ?? "active"),
    address: String(formData.get("address") ?? ""),
    notes: formData.get("notes") ? String(formData.get("notes")) : null,
    tags: String(formData.get("tags") ?? ""),
  };

  const parsed = siteSchema.safeParse(raw);
  if (!parsed.success) {
    return;
  }

  const tagList = parsed.data.tags
    ? parsed.data.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];

  let lat: number | null | undefined = undefined;
  let lng: number | null | undefined = undefined;
  if (parsed.data.address?.trim()) {
    const g = await geocodeAddress(parsed.data.address);
    if (g) {
      lat = g.lat;
      lng = g.lng;
    }
  }

  const db = getDb();
  await db
    .update(sites)
    .set({
      name: parsed.data.name,
      type: parsed.data.type,
      status: parsed.data.status,
      address: parsed.data.address ?? "",
      notes: parsed.data.notes ?? null,
      tags: tagList,
      ...(lat !== undefined && lng !== undefined ? { lat, lng } : {}),
      updatedAt: sql`now()`,
    })
    .where(eq(sites.id, siteId));

  revalidatePath("/sites");
  revalidatePath(`/sites/${siteId}`);
  revalidatePath("/");
}

export async function deleteSite(siteId: string): Promise<void> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db.delete(sites).where(eq(sites.id, siteId));
  revalidatePath("/sites");
  revalidatePath("/");
}

export async function listSites(filters?: {
  q?: string;
  type?: string;
  status?: string;
}) {
  const db = getDb();
  const conditions = [];
  if (filters?.type && filters.type !== "all") {
    conditions.push(eq(sites.type, filters.type));
  }
  if (filters?.status && filters.status !== "all") {
    conditions.push(eq(sites.status, filters.status));
  }
  if (filters?.q?.trim()) {
    const q = `%${filters.q.trim()}%`;
    conditions.push(
      or(ilike(sites.name, q), ilike(sites.address, q), ilike(sites.notes, q))
    );
  }
  const where =
    conditions.length === 0
      ? undefined
      : conditions.length === 1
        ? conditions[0]
        : and(...conditions);

  return db
    .select()
    .from(sites)
    .where(where)
    .orderBy(desc(sites.updatedAt));
}

export async function getSite(id: string) {
  const db = getDb();
  const rows = await db.select().from(sites).where(eq(sites.id, id)).limit(1);
  return rows[0] ?? null;
}
