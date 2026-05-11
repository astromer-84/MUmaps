"use server";

import { auth } from "@clerk/nextjs/server";
import { eq, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, contacts, siteContacts, sites } from "@/db";
import { z } from "zod";

const contactSchema = z.object({
  company: z.string().max(256).optional().nullable(),
  name: z.string().max(256).optional().nullable(),
  phone: z.string().max(64).optional().nullable(),
  email: z
    .union([z.string().email(), z.literal(""), z.null()])
    .optional()
    .nullable(),
  role: z.enum(["trucking", "broker", "operator", "customer", "other"]),
  truckCount: z.number().int().optional().nullable(),
  equipment: z.string().max(5000).optional().nullable(),
  hourlyRate: z.string().max(32).optional().nullable(),
  notes: z.string().max(10000).optional().nullable(),
});

function emptyToNull(v: FormDataEntryValue | null) {
  if (v == null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}

function parseTruckCount(formData: FormData) {
  const v = formData.get("truckCount");
  if (v == null || String(v).trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function createContact(formData: FormData): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const parsed = contactSchema.safeParse({
    company: emptyToNull(formData.get("company")),
    name: emptyToNull(formData.get("name")),
    phone: emptyToNull(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    role: String(formData.get("role") ?? "other"),
    truckCount: parseTruckCount(formData),
    equipment: emptyToNull(formData.get("equipment")),
    hourlyRate: emptyToNull(formData.get("hourlyRate")),
    notes: emptyToNull(formData.get("notes")),
  });
  if (!parsed.success) return;

  const db = getDb();
  await db.insert(contacts).values({
    company: parsed.data.company ?? null,
    name: parsed.data.name ?? null,
    phone: parsed.data.phone ?? null,
    email: parsed.data.email || null,
    role: parsed.data.role,
    truckCount: parsed.data.truckCount ?? null,
    equipment: parsed.data.equipment ?? null,
    hourlyRate: parsed.data.hourlyRate ?? null,
    notes: parsed.data.notes ?? null,
  });

  revalidatePath("/contacts");
}

export async function updateContact(
  contactId: string,
  formData: FormData
): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;

  const parsed = contactSchema.safeParse({
    company: emptyToNull(formData.get("company")),
    name: emptyToNull(formData.get("name")),
    phone: emptyToNull(formData.get("phone")),
    email: emptyToNull(formData.get("email")),
    role: String(formData.get("role") ?? "other"),
    truckCount: parseTruckCount(formData),
    equipment: emptyToNull(formData.get("equipment")),
    hourlyRate: emptyToNull(formData.get("hourlyRate")),
    notes: emptyToNull(formData.get("notes")),
  });
  if (!parsed.success) return;

  const db = getDb();
  await db
    .update(contacts)
    .set({
      company: parsed.data.company ?? null,
      name: parsed.data.name ?? null,
      phone: parsed.data.phone ?? null,
      email: parsed.data.email || null,
      role: parsed.data.role,
      truckCount: parsed.data.truckCount ?? null,
      equipment: parsed.data.equipment ?? null,
      hourlyRate: parsed.data.hourlyRate ?? null,
      notes: parsed.data.notes ?? null,
      updatedAt: new Date(),
    })
    .where(eq(contacts.id, contactId));

  revalidatePath("/contacts");
  revalidatePath(`/contacts/${contactId}`);
}

export async function listContacts() {
  const db = getDb();
  return db.select().from(contacts).orderBy(desc(contacts.updatedAt));
}

export async function getContact(id: string) {
  const db = getDb();
  const rows = await db.select().from(contacts).where(eq(contacts.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function linkContactToSite(
  siteId: string,
  contactId: string,
  relationship: string
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db
    .insert(siteContacts)
    .values({ siteId, contactId, relationship })
    .onConflictDoNothing({
      target: [siteContacts.siteId, siteContacts.contactId],
    });
  revalidatePath(`/sites/${siteId}`);
  revalidatePath(`/contacts/${contactId}`);
}

export async function linkContactToSiteForm(
  siteId: string,
  formData: FormData
) {
  const contactId = String(formData.get("contactId") ?? "").trim();
  const relationship = String(formData.get("relationship") ?? "dispatch");
  if (!contactId) throw new Error("Contact required");
  await linkContactToSite(siteId, contactId, relationship);
}

export async function unlinkContact(siteId: string, linkId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db.delete(siteContacts).where(eq(siteContacts.id, linkId));
  revalidatePath(`/sites/${siteId}`);
}

export async function listSiteContactLinks(siteId: string) {
  const db = getDb();
  return db
    .select({
      linkId: siteContacts.id,
      relationship: siteContacts.relationship,
      contact: contacts,
    })
    .from(siteContacts)
    .innerJoin(contacts, eq(siteContacts.contactId, contacts.id))
    .where(eq(siteContacts.siteId, siteId));
}

export async function listSitesForContact(contactId: string) {
  const db = getDb();
  return db
    .select({ site: sites, relationship: siteContacts.relationship })
    .from(siteContacts)
    .innerJoin(sites, eq(siteContacts.siteId, sites.id))
    .where(eq(siteContacts.contactId, contactId));
}
