"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { createSiteWithResult } from "@/actions/sites";

/** Minimal CSV: expects header row with name, type, status, address, notes, tags */
export async function importSitesFromCsv(text: string) {
  const { userId } = await auth();
  if (!userId) return { error: "Unauthorized" as const };

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return { error: "empty" as const };

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (name: string) => header.indexOf(name);

  const iName = idx("name");
  const iType = idx("type");
  const iStatus = idx("status");
  const iAddress = idx("address");
  const iNotes = idx("notes");
  const iTags = idx("tags");

  if (iName < 0) return { error: "missing_name_column" as const };

  let created = 0;
  const errors: string[] = [];

  for (let r = 1; r < lines.length; r++) {
    const cols = splitCsvLine(lines[r]);
    const name = cols[iName]?.trim();
    if (!name) continue;
    const type = (cols[iType]?.trim() || "other") as
      | "pit"
      | "dump"
      | "jobsite"
      | "yard"
      | "shop"
      | "other";
    const status = (cols[iStatus]?.trim() || "active") as
      | "active"
      | "inactive"
      | "pending";
    const address = cols[iAddress]?.trim() ?? "";
    const notes = cols[iNotes]?.trim() ?? "";
    const tags = cols[iTags]?.trim() ?? "";

    const fd = new FormData();
    fd.set("name", name);
    fd.set("type", type);
    fd.set("status", status);
    fd.set("address", address);
    fd.set("notes", notes);
    fd.set("tags", tags);

    const res = await createSiteWithResult(fd);
    if ("error" in res && res.error) {
      errors.push(`Row ${r + 1}: ${JSON.stringify(res.error)}`);
    } else {
      created++;
    }
  }

  return { created, errors };
}

export async function importCsvFromForm(formData: FormData) {
  const text = String(formData.get("csv") ?? "");
  const res = await importSitesFromCsv(text);
  if ("error" in res && res.error) {
    redirect(`/import?csv=err&reason=${encodeURIComponent(res.error)}`);
  }
  redirect(
    `/import?csv=ok&created=${res.created}&errs=${res.errors.length}`
  );
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQ = !inQ;
      continue;
    }
    if (c === "," && !inQ) {
      out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  out.push(cur.trim());
  return out;
}
