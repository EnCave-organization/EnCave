ALTER TABLE "caves" ADD COLUMN "validation" text DEFAULT 'validee' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "paiement_compte_reel" boolean DEFAULT false NOT NULL;
