ALTER TABLE "caves" ADD COLUMN "histoire" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "cepages" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "gare" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "gare_minutes" integer;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "parking_places" integer;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "accueil_cars" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "liens" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "photos" text[] DEFAULT '{}'::text[] NOT NULL;