"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, siteDistances, sites } from "@/db";
import { getDrivingRoute } from "@/lib/ors";

export async function listDistancesForSite(siteId: string) {
  const db = getDb();
  const rows = await db
    .select({
      id: siteDistances.id,
      miles: siteDistances.miles,
      driveMinutes: siteDistances.driveMinutes,
      source: siteDistances.source,
      fromSiteId: siteDistances.fromSiteId,
      toSiteId: siteDistances.toSiteId,
      otherName: sites.name,
    })
    .from(siteDistances)
    .innerJoin(sites, eq(siteDistances.toSiteId, sites.id))
    .where(eq(siteDistances.fromSiteId, siteId));

  const rows2 = await db
    .select({
      id: siteDistances.id,
      miles: siteDistances.miles,
      driveMinutes: siteDistances.driveMinutes,
      source: siteDistances.source,
      fromSiteId: siteDistances.fromSiteId,
      toSiteId: siteDistances.toSiteId,
      otherName: sites.name,
    })
    .from(siteDistances)
    .innerJoin(sites, eq(siteDistances.fromSiteId, sites.id))
    .where(eq(siteDistances.toSiteId, siteId));

  return { outbound: rows, inbound: rows2 };
}

export async function upsertDistance(
  fromSiteId: string,
  toSiteId: string,
  miles: string | null,
  driveMinutes: number | null,
  source: "manual" | "ors" | "google"
) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  if (fromSiteId === toSiteId) throw new Error("From and to must differ");

  const db = getDb();
  const existing = await db
    .select({ id: siteDistances.id })
    .from(siteDistances)
    .where(
      and(
        eq(siteDistances.fromSiteId, fromSiteId),
        eq(siteDistances.toSiteId, toSiteId)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(siteDistances)
      .set({
        miles: miles ?? null,
        driveMinutes: driveMinutes ?? null,
        source,
        computedAt: new Date(),
      })
      .where(eq(siteDistances.id, existing[0].id));
  } else {
    await db.insert(siteDistances).values({
      fromSiteId,
      toSiteId,
      miles: miles ?? null,
      driveMinutes: driveMinutes ?? null,
      source,
    });
  }

  revalidatePath(`/sites/${fromSiteId}`);
  revalidatePath(`/sites/${toSiteId}`);
}

export async function computeDistanceOrs(fromSiteId: string, toSiteId: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  const [a, b] = await Promise.all([
    db.select().from(sites).where(eq(sites.id, fromSiteId)).limit(1),
    db.select().from(sites).where(eq(sites.id, toSiteId)).limit(1),
  ]);
  const A = a[0];
  const B = b[0];
  if (!A?.lat || !A?.lng || !B?.lat || !B?.lng) {
    return { error: "Both sites need coordinates (save addresses with geocode)." };
  }
  const route = await getDrivingRoute(
    { lat: A.lat, lng: A.lng },
    { lat: B.lat, lng: B.lng }
  );
  if (!route) {
    return { error: "Could not compute route (check OPENROUTESERVICE_API_KEY)." };
  }
  await upsertDistance(
    fromSiteId,
    toSiteId,
    route.miles.toFixed(2),
    route.minutes,
    "ors"
  );
  return { success: true, miles: route.miles, minutes: route.minutes };
}

export async function deleteDistance(id: string, siteIdForRevalidate: string) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");
  const db = getDb();
  await db.delete(siteDistances).where(eq(siteDistances.id, id));
  revalidatePath(`/sites/${siteIdForRevalidate}`);
}

export async function closestSitesFrom(
  originSiteId: string,
  kind: "pit" | "dump" | "all"
) {
  const db = getDb();
  const [origin] = await db
    .select()
    .from(sites)
    .where(eq(sites.id, originSiteId))
    .limit(1);
  if (!origin?.lat || !origin?.lng) {
    return { error: "Origin site needs coordinates." };
  }

  const candidates =
    kind === "all"
      ? await db.select().from(sites)
      : await db
          .select()
          .from(sites)
          .where(eq(sites.type, kind === "pit" ? "pit" : "dump"));

  const scored: { site: (typeof sites)["$inferSelect"]; miles: number }[] = [];
  for (const s of candidates) {
    if (s.id === originSiteId) continue;
    if (s.lat == null || s.lng == null) continue;
    const d = haversine(origin.lat, origin.lng, s.lat, s.lng);
    scored.push({ site: s, miles: d });
  }
  scored.sort((a, b) => a.miles - b.miles);
  return { origin, closest: scored.slice(0, 10) };
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function submitManualDistance(
  fromSiteId: string,
  formData: FormData
) {
  const toSiteId = String(formData.get("toSiteId") ?? "").trim();
  const miles = String(formData.get("miles") ?? "").trim();
  const minutesRaw = String(formData.get("minutes") ?? "").trim();
  const minutes = minutesRaw ? Number(minutesRaw) : null;
  if (!toSiteId) throw new Error("Destination required");
  await upsertDistance(
    fromSiteId,
    toSiteId,
    miles || null,
    Number.isFinite(minutes) ? minutes : null,
    "manual"
  );
}

export async function submitOrsDistance(
  fromSiteId: string,
  formData: FormData
) {
  const toSiteId = String(formData.get("toSiteId") ?? "").trim();
  if (!toSiteId) return { error: "Destination required" as const };
  return computeDistanceOrs(fromSiteId, toSiteId);
}
