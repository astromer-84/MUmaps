"use server";

import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import { getDb, sitePhotos, siteDocuments } from "@/db";

export async function uploadSitePhoto(siteId: string, formData: FormData) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { error: "BLOB_READ_WRITE_TOKEN is not set" };
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No file" };
  }
  const caption = String(formData.get("caption") ?? "").trim() || null;

  let blob;
  try {
    blob = await put(`sites/${siteId}/photos/${Date.now()}-${file.name}`, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  } catch {
    return { error: "Blob upload failed" };
  }

  const db = getDb();
  await db.insert(sitePhotos).values({
    siteId,
    blobUrl: blob.url,
    pathname: blob.pathname,
    caption,
  });
  revalidatePath(`/sites/${siteId}`);
  return { success: true, url: blob.url };
}

export async function uploadSiteDocument(siteId: string, formData: FormData) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { error: "BLOB_READ_WRITE_TOKEN is not set" };
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No file" };
  }
  const label = String(formData.get("label") ?? "other");
  const expiresOnRaw = String(formData.get("expiresOn") ?? "").trim();
  const expiresOn = expiresOnRaw ? expiresOnRaw : null;

  let blob;
  try {
    blob = await put(`sites/${siteId}/docs/${Date.now()}-${file.name}`, file, {
      access: "public",
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
  } catch {
    return { error: "Blob upload failed" };
  }

  const db = getDb();
  await db.insert(siteDocuments).values({
    siteId,
    blobUrl: blob.url,
    pathname: blob.pathname,
    label,
    expiresOn: expiresOn ?? undefined,
  });
  revalidatePath(`/sites/${siteId}`);
  return { success: true, url: blob.url };
}

export async function listSitePhotos(siteId: string) {
  const db = getDb();
  return db.select().from(sitePhotos).where(eq(sitePhotos.siteId, siteId));
}

export async function listSiteDocuments(siteId: string) {
  const db = getDb();
  return db.select().from(siteDocuments).where(eq(siteDocuments.siteId, siteId));
}
