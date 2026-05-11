const SITE_TYPES = ["pit", "dump", "jobsite", "yard", "shop", "other"] as const;
const SITE_STATUS = ["active", "inactive", "pending"] as const;
const CONTACT_ROLES = ["trucking", "broker", "operator", "customer", "other"] as const;
const MAT_CATS = ["rock", "sand", "fill", "dump_fee", "other"] as const;
const MAT_UNITS = ["ton", "yard", "load", "hour"] as const;

export type SiteType = (typeof SITE_TYPES)[number];
export type SiteStatus = (typeof SITE_STATUS)[number];

export function safeSiteType(v: unknown): SiteType {
  const s = typeof v === "string" ? v : "";
  return SITE_TYPES.includes(s as SiteType) ? (s as SiteType) : "other";
}

export function safeSiteStatus(v: unknown): SiteStatus {
  const s = typeof v === "string" ? v : "";
  return SITE_STATUS.includes(s as SiteStatus) ? (s as SiteStatus) : "active";
}

export function safeContactRole(v: unknown): (typeof CONTACT_ROLES)[number] {
  const s = typeof v === "string" ? v : "";
  return CONTACT_ROLES.includes(s as (typeof CONTACT_ROLES)[number])
    ? (s as (typeof CONTACT_ROLES)[number])
    : "other";
}

export function safeMaterialCategory(v: unknown): (typeof MAT_CATS)[number] {
  const s = typeof v === "string" ? v : "";
  return MAT_CATS.includes(s as (typeof MAT_CATS)[number])
    ? (s as (typeof MAT_CATS)[number])
    : "other";
}

export function safeMaterialUnit(v: unknown): (typeof MAT_UNITS)[number] {
  const s = typeof v === "string" ? v : "";
  return MAT_UNITS.includes(s as (typeof MAT_UNITS)[number])
    ? (s as (typeof MAT_UNITS)[number])
    : "ton";
}
