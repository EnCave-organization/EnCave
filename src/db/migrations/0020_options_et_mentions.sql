ALTER TABLE "caves" ADD COLUMN "raison_sociale" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "forme_juridique" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "conditions_particulieres" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "offre_textes" ADD COLUMN "options" text[] DEFAULT '{}'::text[] NOT NULL;