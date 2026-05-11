"use server";

import { auth } from "@clerk/nextjs/server";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, siteNotes } from "@/db";

export async function addSiteNote(siteId: string, body: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const text = body.trim();
  if (!text) throw new Error("Empty note");

  const db = getDb();
  await db.insert(siteNotes).values({ siteId, userId, body: text });
  revalidatePath(`/sites/${siteId}`);
}

export async function addSiteNoteForm(siteId: string, formData: FormData) {
  const body = String(formData.get("body") ?? "");
  await addSiteNote(siteId, body);
}

export async function listSiteNotes(siteId: string) {
  const db = getDb();
  return db
    .select()
    .from(siteNotes)
    .where(eq(siteNotes.siteId, siteId))
    .orderBy(desc(siteNotes.createdAt));
}
