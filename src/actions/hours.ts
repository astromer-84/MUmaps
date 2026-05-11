"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, siteHours } from "@/db";

export async function saveSiteHours(
  siteId: string,
  formData: FormData
): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const db = getDb();
  await db.delete(siteHours).where(eq(siteHours.siteId, siteId));

  const rows: (typeof siteHours.$inferInsert)[] = [];
  for (let weekday = 0; weekday < 7; weekday++) {
    const closed = formData.get(`closed_${weekday}`) === "on";
    const openTime = String(formData.get(`open_${weekday}`) ?? "").trim();
    const closeTime = String(formData.get(`close_${weekday}`) ?? "").trim();
    rows.push({
      siteId,
      weekday,
      openTime: openTime || null,
      closeTime: closeTime || null,
      closed,
    });
  }
  if (rows.length) await db.insert(siteHours).values(rows);

  revalidatePath(`/sites/${siteId}`);
}

export async function listSiteHours(siteId: string) {
  const db = getDb();
  return db
    .select()
    .from(siteHours)
    .where(eq(siteHours.siteId, siteId))
    .orderBy(siteHours.weekday);
}
