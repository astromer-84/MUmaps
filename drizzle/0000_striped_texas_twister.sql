CREATE TABLE "contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"company" varchar(256),
	"name" varchar(256),
	"phone" varchar(64),
	"email" varchar(256),
	"role" varchar(32) DEFAULT 'other' NOT NULL,
	"truck_count" integer,
	"equipment" text,
	"hourly_rate" varchar(32),
	"notes" text,
	"source_import_item_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"import_job_id" uuid NOT NULL,
	"target_type" varchar(32) NOT NULL,
	"proposed_data" jsonb NOT NULL,
	"extracted_fields" jsonb,
	"confidence" varchar(16),
	"action" varchar(16) DEFAULT 'create' NOT NULL,
	"target_entity_id" uuid,
	"status" varchar(16) DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "import_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"method" varchar(32) NOT NULL,
	"status" varchar(32) DEFAULT 'draft' NOT NULL,
	"source_label" varchar(512),
	"raw_input" text,
	"raw_blob_url" text,
	"created_by_user_id" varchar(128) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "material_price_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"material_id" uuid NOT NULL,
	"price" varchar(32) NOT NULL,
	"effective_at" timestamp with time zone DEFAULT now() NOT NULL,
	"changed_by_user_id" varchar(128),
	"source_import_item_id" uuid
);
--> statement-breakpoint
CREATE TABLE "site_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"contact_id" uuid NOT NULL,
	"relationship" varchar(32) DEFAULT 'dispatch' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_distances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"from_site_id" uuid NOT NULL,
	"to_site_id" uuid NOT NULL,
	"miles" varchar(32),
	"drive_minutes" integer,
	"source" varchar(16) DEFAULT 'manual' NOT NULL,
	"computed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"blob_url" text NOT NULL,
	"pathname" varchar(512),
	"label" varchar(32) DEFAULT 'other' NOT NULL,
	"expires_on" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_hours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"weekday" integer NOT NULL,
	"open_time" varchar(8),
	"close_time" varchar(8),
	"closed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_materials" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"name" varchar(256) NOT NULL,
	"category" varchar(32) DEFAULT 'other' NOT NULL,
	"price" varchar(32) DEFAULT '0' NOT NULL,
	"unit" varchar(16) DEFAULT 'ton' NOT NULL,
	"stockpile_status" varchar(16) DEFAULT 'none' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"source_import_item_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"user_id" varchar(128) NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"blob_url" text NOT NULL,
	"pathname" varchar(512),
	"caption" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_shares" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"site_id" uuid NOT NULL,
	"token" varchar(64) NOT NULL,
	"label" varchar(256),
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(256) NOT NULL,
	"type" varchar(32) DEFAULT 'other' NOT NULL,
	"status" varchar(32) DEFAULT 'active' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"notes" text,
	"tags" jsonb DEFAULT '[]'::jsonb,
	"source_import_item_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "import_items" ADD CONSTRAINT "import_items_import_job_id_import_jobs_id_fk" FOREIGN KEY ("import_job_id") REFERENCES "public"."import_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "material_price_history" ADD CONSTRAINT "material_price_history_material_id_site_materials_id_fk" FOREIGN KEY ("material_id") REFERENCES "public"."site_materials"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_contacts" ADD CONSTRAINT "site_contacts_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_contacts" ADD CONSTRAINT "site_contacts_contact_id_contacts_id_fk" FOREIGN KEY ("contact_id") REFERENCES "public"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_distances" ADD CONSTRAINT "site_distances_from_site_id_sites_id_fk" FOREIGN KEY ("from_site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_distances" ADD CONSTRAINT "site_distances_to_site_id_sites_id_fk" FOREIGN KEY ("to_site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_documents" ADD CONSTRAINT "site_documents_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_hours" ADD CONSTRAINT "site_hours_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_materials" ADD CONSTRAINT "site_materials_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_notes" ADD CONSTRAINT "site_notes_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_photos" ADD CONSTRAINT "site_photos_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_shares" ADD CONSTRAINT "site_shares_site_id_sites_id_fk" FOREIGN KEY ("site_id") REFERENCES "public"."sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "import_items_job_idx" ON "import_items" USING btree ("import_job_id");--> statement-breakpoint
CREATE INDEX "material_price_history_material_idx" ON "material_price_history" USING btree ("material_id");--> statement-breakpoint
CREATE UNIQUE INDEX "site_contact_unique" ON "site_contacts" USING btree ("site_id","contact_id");--> statement-breakpoint
CREATE INDEX "site_contacts_site_idx" ON "site_contacts" USING btree ("site_id");--> statement-breakpoint
CREATE UNIQUE INDEX "site_distance_pair" ON "site_distances" USING btree ("from_site_id","to_site_id");--> statement-breakpoint
CREATE INDEX "site_distances_from_idx" ON "site_distances" USING btree ("from_site_id");--> statement-breakpoint
CREATE INDEX "site_documents_site_idx" ON "site_documents" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "site_hours_site_idx" ON "site_hours" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "site_materials_site_idx" ON "site_materials" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "site_notes_site_idx" ON "site_notes" USING btree ("site_id");--> statement-breakpoint
CREATE INDEX "site_photos_site_idx" ON "site_photos" USING btree ("site_id");--> statement-breakpoint
CREATE UNIQUE INDEX "site_shares_token_unique" ON "site_shares" USING btree ("token");--> statement-breakpoint
CREATE INDEX "sites_type_idx" ON "sites" USING btree ("type");--> statement-breakpoint
CREATE INDEX "sites_status_idx" ON "sites" USING btree ("status");