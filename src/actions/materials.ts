"use server";

import { auth } from "@clerk/nextjs/server";
import { eq, desc, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, siteMaterials, materialPriceHistory } from "@/db";
import { z } from "zod";

const materialSchema = z.object({
  name: z.string().min(1).max(256),
  category: z.enum(["rock", "sand", "fill", "dump_fee", "other"]),
  price: z.string().min(1).max(32),
  unit: z.enum(["ton", "yard", "load", "hour"]),
  stockpileStatus: z.enum(["low", "ok", "high", "none"]),
});

export async function addMaterial(
  siteId: string,
  formData: FormData
): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const parsed = materialSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? "other"),
    price: String(formData.get("price") ?? "0"),
    unit: String(formData.get("unit") ?? "ton"),
    stockpileStatus: String(formData.get("stockpileStatus") ?? "none"),
  });
  if (!parsed.success) return;

  const db = getDb();
  const [m] = await db
    .insert(siteMaterials)
    .values({
      siteId,
      ...parsed.data,
    })
    .returning({ id: siteMaterials.id });

  if (m) {
    await db.insert(materialPriceHistory).values({
      materialId: m.id,
      price: parsed.data.price,
      changedByUserId: userId,
    });
  }

  revalidatePath(`/sites/${siteId}`);
}

export async function updateMaterial(
  siteId: string,
  materialId: string,
  formData: FormData
): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const parsed = materialSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    category: String(formData.get("category") ?? "other"),
    price: String(formData.get("price") ?? "0"),
    unit: String(formData.get("unit") ?? "ton"),
    stockpileStatus: String(formData.get("stockpileStatus") ?? "none"),
  });
  if (!parsed.success) return;

  const db = getDb();
  const [existing] = await db
    .select({ price: siteMaterials.price })
    .from(siteMaterials)
    .where(eq(siteMaterials.id, materialId))
    .limit(1);

  await db
    .update(siteMaterials)
    .set({ ...parsed.data, updatedAt: sql`now()` })
    .where(eq(siteMaterials.id, materialId));

  if (existing && existing.price !== parsed.data.price) {
    await db.insert(materialPriceHistory).values({
      materialId,
      price: parsed.data.price,
      changedByUserId: userId,
    });
  }

  revalidatePath(`/sites/${siteId}`);
}

export async function deleteMaterial(
  siteId: string,
  materialId: string
): Promise<void> {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db.delete(siteMaterials).where(eq(siteMaterials.id, materialId));
  revalidatePath(`/sites/${siteId}`);
}

export async function listMaterials(siteId: string) {
  const db = getDb();
  return db
    .select()
    .from(siteMaterials)
    .where(eq(siteMaterials.siteId, siteId))
    .orderBy(desc(siteMaterials.updatedAt));
}

export async function listPriceHistory(materialId: string) {
  const db = getDb();
  return db
    .select()
    .from(materialPriceHistory)
    .where(eq(materialPriceHistory.materialId, materialId))
    .orderBy(desc(materialPriceHistory.effectiveAt));
}
