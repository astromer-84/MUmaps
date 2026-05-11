"use server";

import { auth } from "@clerk/nextjs/server";
import { and, desc, eq, isNull, or, gt } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { nanoid } from "nanoid";
import { getDb, siteShares } from "@/db";

export async function createSiteShare(
  siteId: string,
  label: string | null,
  expiresAt: Date | null
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const token = nanoid(32);
  const db = getDb();
  await db.insert(siteShares).values({
    siteId,
    token,
    label: label?.trim() || null,
    expiresAt,
  });
  revalidatePath(`/sites/${siteId}`);
  return { token };
}

export async function listSiteShares(siteId: string) {
  const db = getDb();
  return db
    .select()
    .from(siteShares)
    .where(eq(siteShares.siteId, siteId))
    .orderBy(desc(siteShares.createdAt));
}

export async function revokeSiteShare(siteId: string, shareId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db
    .update(siteShares)
    .set({ revokedAt: new Date() })
    .where(and(eq(siteShares.id, shareId), eq(siteShares.siteId, siteId)));
  revalidatePath(`/sites/${siteId}`);
}

export async function createSiteShareFromForm(
  siteId: string,
  formData: FormData
): Promise<void> {
  const label = String(formData.get("label") ?? "").trim() || null;
  const exp = String(formData.get("expires") ?? "").trim();
  const expiresAt = exp ? new Date(exp) : null;
  await createSiteShare(siteId, label, expiresAt);
}

export async function getShareAccess(siteId: string, token: string) {
  const db = getDb();
  const now = new Date();
  const rows = await db
    .select()
    .from(siteShares)
    .where(
      and(
        eq(siteShares.siteId, siteId),
        eq(siteShares.token, token),
        isNull(siteShares.revokedAt),
        or(isNull(siteShares.expiresAt), gt(siteShares.expiresAt, now))
      )
    )
    .limit(1);
  return rows[0] ?? null;
}
