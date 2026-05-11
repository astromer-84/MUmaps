"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { listSites } from "@/actions/sites";
import {
  getDb,
  sites,
  contacts,
  siteMaterials,
  materialPriceHistory,
  importItems,
} from "@/db";
import { geocodeAddress } from "@/lib/geocode";
import { namesLooselyMatch } from "@/lib/dedupe";
import {
  safeContactRole,
  safeMaterialCategory,
  safeMaterialUnit,
  safeSiteStatus,
  safeSiteType,
} from "@/lib/site-enums";

export async function applyImportItem(itemId: string): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const db = getDb();
  const [row] = await db
    .select()
    .from(importItems)
    .where(eq(importItems.id, itemId))
    .limit(1);
  if (!row || row.status !== "pending") {
    return;
  }

  if (row.targetType === "site") {
    const p = row.proposedData as {
      name?: string;
      type?: string;
      status?: string;
      address?: string;
      notes?: string;
      tags?: string[];
    };
    if (!p.name?.trim()) return;

    let lat: number | undefined;
    let lng: number | undefined;
    if (p.address?.trim()) {
      const g = await geocodeAddress(p.address);
      if (g) {
        lat = g.lat;
        lng = g.lng;
      }
    }

    const [created] = await db
      .insert(sites)
      .values({
        name: p.name.trim(),
        type: safeSiteType(p.type),
        status: safeSiteStatus(p.status),
        address: p.address?.trim() ?? "",
        notes: p.notes ?? null,
        tags: p.tags ?? [],
        lat,
        lng,
        sourceImportItemId: row.id,
      })
      .returning({ id: sites.id });

    await db
      .update(importItems)
      .set({ status: "applied", targetEntityId: created?.id })
      .where(eq(importItems.id, itemId));

    revalidatePath("/sites");
    revalidatePath("/");
    revalidatePath(`/import/${row.importJobId}`);
    return;
  }

  if (row.targetType === "contact") {
    const p = row.proposedData as {
      company?: string;
      name?: string;
      phone?: string;
      email?: string;
      role?: string;
      notes?: string;
    };

    const [created] = await db
      .insert(contacts)
      .values({
        company: p.company ?? null,
        name: p.name ?? null,
        phone: p.phone ?? null,
        email: p.email ?? null,
        role: safeContactRole(p.role),
        notes: p.notes ?? null,
        sourceImportItemId: row.id,
      })
      .returning({ id: contacts.id });

    await db
      .update(importItems)
      .set({ status: "applied", targetEntityId: created?.id })
      .where(eq(importItems.id, itemId));

    revalidatePath("/contacts");
    revalidatePath(`/import/${row.importJobId}`);
    return;
  }

  if (row.targetType === "material") {
    const p = row.proposedData as {
      siteName?: string;
      materialName?: string;
      category?: string;
      price?: string;
      unit?: string;
    };
    if (!p.materialName?.trim() || !p.price?.trim()) {
      return;
    }

    const allSites = await listSites();
    let siteId: string | undefined;
    if (p.siteName?.trim()) {
      const match = allSites.find((s) =>
        namesLooselyMatch(p.siteName!.trim(), s.name)
      );
      siteId = match?.id;
    }
    if (!siteId) {
      return;
    }

    const [m] = await db
      .insert(siteMaterials)
      .values({
        siteId,
        name: p.materialName.trim(),
        category: safeMaterialCategory(p.category),
        price: p.price.trim(),
        unit: safeMaterialUnit(p.unit),
        sourceImportItemId: row.id,
      })
      .returning({ id: siteMaterials.id });

    if (m) {
      await db.insert(materialPriceHistory).values({
        materialId: m.id,
        price: p.price.trim(),
        changedByUserId: userId,
        sourceImportItemId: row.id,
      });
    }

    await db
      .update(importItems)
      .set({ status: "applied", targetEntityId: m?.id })
      .where(eq(importItems.id, itemId));

    revalidatePath(`/sites/${siteId}`);
    revalidatePath(`/import/${row.importJobId}`);
    return;
  }

  return;
}

export async function skipImportItem(itemId: string): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;
  const db = getDb();
  const [row] = await db
    .select({ importJobId: importItems.importJobId })
    .from(importItems)
    .where(eq(importItems.id, itemId))
    .limit(1);
  await db
    .update(importItems)
    .set({ status: "rejected" })
    .where(eq(importItems.id, itemId));
  if (row) revalidatePath(`/import/${row.importJobId}`);
}
