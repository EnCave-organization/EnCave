ALTER TYPE "public"."type_message" ADD VALUE 'remerciement';--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "lien_avis_google" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "note_apres" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "visiteurs" ADD COLUMN "avis_invite_le" timestamp with time zone;