import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const sites = pgTable(
  "sites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 256 }).notNull(),
    type: varchar("type", { length: 32 }).notNull().default("other"),
    status: varchar("status", { length: 32 }).notNull().default("active"),
    address: text("address").notNull().default(""),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    notes: text("notes"),
    tags: jsonb("tags").$type<string[]>().default([]),
    sourceImportItemId: uuid("source_import_item_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sites_type_idx").on(t.type), index("sites_status_idx").on(t.status)]
);

export const siteMaterials = pgTable(
  "site_materials",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 256 }).notNull(),
    category: varchar("category", { length: 32 }).notNull().default("other"),
    price: varchar("price", { length: 32 }).notNull().default("0"),
    unit: varchar("unit", { length: 16 }).notNull().default("ton"),
    stockpileStatus: varchar("stockpile_status", { length: 16 })
      .notNull()
      .default("none"),
    active: boolean("active").notNull().default(true),
    sourceImportItemId: uuid("source_import_item_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("site_materials_site_idx").on(t.siteId)]
);

export const materialPriceHistory = pgTable(
  "material_price_history",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    materialId: uuid("material_id")
      .notNull()
      .references(() => siteMaterials.id, { onDelete: "cascade" }),
    price: varchar("price", { length: 32 }).notNull(),
    effectiveAt: timestamp("effective_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    changedByUserId: varchar("changed_by_user_id", { length: 128 }),
    sourceImportItemId: uuid("source_import_item_id"),
  },
  (t) => [index("material_price_history_material_idx").on(t.materialId)]
);

export const contacts = pgTable("contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  company: varchar("company", { length: 256 }),
  name: varchar("name", { length: 256 }),
  phone: varchar("phone", { length: 64 }),
  email: varchar("email", { length: 256 }),
  role: varchar("role", { length: 32 }).notNull().default("other"),
  truckCount: integer("truck_count"),
  equipment: text("equipment"),
  hourlyRate: varchar("hourly_rate", { length: 32 }),
  notes: text("notes"),
  sourceImportItemId: uuid("source_import_item_id"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const siteContacts = pgTable(
  "site_contacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    contactId: uuid("contact_id")
      .notNull()
      .references(() => contacts.id, { onDelete: "cascade" }),
    relationship: varchar("relationship", { length: 32 })
      .notNull()
      .default("dispatch"),
  },
  (t) => [
    uniqueIndex("site_contact_unique").on(t.siteId, t.contactId),
    index("site_contacts_site_idx").on(t.siteId),
  ]
);

export const siteHours = pgTable(
  "site_hours",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    openTime: varchar("open_time", { length: 8 }),
    closeTime: varchar("close_time", { length: 8 }),
    closed: boolean("closed").notNull().default(false),
  },
  (t) => [index("site_hours_site_idx").on(t.siteId)]
);

export const siteNotes = pgTable(
  "site_notes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 128 }).notNull(),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("site_notes_site_idx").on(t.siteId)]
);

export const sitePhotos = pgTable(
  "site_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    blobUrl: text("blob_url").notNull(),
    pathname: varchar("pathname", { length: 512 }),
    caption: text("caption"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("site_photos_site_idx").on(t.siteId)]
);

export const siteDocuments = pgTable(
  "site_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    blobUrl: text("blob_url").notNull(),
    pathname: varchar("pathname", { length: 512 }),
    label: varchar("label", { length: 32 }).notNull().default("other"),
    expiresOn: date("expires_on"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("site_documents_site_idx").on(t.siteId)]
);

export const siteDistances = pgTable(
  "site_distances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromSiteId: uuid("from_site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    toSiteId: uuid("to_site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    miles: varchar("miles", { length: 32 }),
    driveMinutes: integer("drive_minutes"),
    source: varchar("source", { length: 16 }).notNull().default("manual"),
    computedAt: timestamp("computed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("site_distance_pair").on(t.fromSiteId, t.toSiteId),
    index("site_distances_from_idx").on(t.fromSiteId),
  ]
);

export const importJobs = pgTable("import_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  method: varchar("method", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("draft"),
  sourceLabel: varchar("source_label", { length: 512 }),
  rawInput: text("raw_input"),
  rawBlobUrl: text("raw_blob_url"),
  createdByUserId: varchar("created_by_user_id", { length: 128 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const importItems = pgTable(
  "import_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    importJobId: uuid("import_job_id")
      .notNull()
      .references(() => importJobs.id, { onDelete: "cascade" }),
    targetType: varchar("target_type", { length: 32 }).notNull(),
    proposedData: jsonb("proposed_data").notNull(),
    extractedFields: jsonb("extracted_fields"),
    confidence: varchar("confidence", { length: 16 }),
    action: varchar("action", { length: 16 }).notNull().default("create"),
    targetEntityId: uuid("target_entity_id"),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
  },
  (t) => [index("import_items_job_idx").on(t.importJobId)]
);

export const siteShares = pgTable(
  "site_shares",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    siteId: uuid("site_id")
      .notNull()
      .references(() => sites.id, { onDelete: "cascade" }),
    token: varchar("token", { length: 64 }).notNull(),
    label: varchar("label", { length: 256 }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("site_shares_token_unique").on(t.token)]
);

export const sitesRelations = relations(sites, ({ many }) => ({
  materials: many(siteMaterials),
  hours: many(siteHours),
  notes: many(siteNotes),
  photos: many(sitePhotos),
  documents: many(siteDocuments),
  distancesFrom: many(siteDistances, { relationName: "distancesFrom" }),
  distancesTo: many(siteDistances, { relationName: "distancesTo" }),
  siteContacts: many(siteContacts),
  shares: many(siteShares),
}));

export const siteMaterialsRelations = relations(siteMaterials, ({ one, many }) => ({
  site: one(sites, { fields: [siteMaterials.siteId], references: [sites.id] }),
  priceHistory: many(materialPriceHistory),
}));

export const materialPriceHistoryRelations = relations(
  materialPriceHistory,
  ({ one }) => ({
    material: one(siteMaterials, {
      fields: [materialPriceHistory.materialId],
      references: [siteMaterials.id],
    }),
  })
);

export const contactsRelations = relations(contacts, ({ many }) => ({
  siteContacts: many(siteContacts),
}));

export const siteContactsRelations = relations(siteContacts, ({ one }) => ({
  site: one(sites, { fields: [siteContacts.siteId], references: [sites.id] }),
  contact: one(contacts, {
    fields: [siteContacts.contactId],
    references: [contacts.id],
  }),
}));

export const siteDistancesRelations = relations(siteDistances, ({ one }) => ({
  fromSite: one(sites, {
    fields: [siteDistances.fromSiteId],
    references: [sites.id],
    relationName: "distancesFrom",
  }),
  toSite: one(sites, {
    fields: [siteDistances.toSiteId],
    references: [sites.id],
    relationName: "distancesTo",
  }),
}));
