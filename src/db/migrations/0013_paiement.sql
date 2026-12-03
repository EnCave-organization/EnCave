CREATE TYPE "public"."etat_paiement" AS ENUM('en_attente', 'reussi', 'echoue', 'annule');--> statement-breakpoint
CREATE TYPE "public"."fournisseur_paiement" AS ENUM('simulation', 'stripe');--> statement-breakpoint
CREATE TYPE "public"."mode_paiement" AS ENUM('aucun', 'sur_place', 'acompte', 'complet');--> statement-breakpoint
CREATE TYPE "public"."moyen_paiement" AS ENUM('twint', 'carte');--> statement-breakpoint
CREATE TYPE "public"."sens_paiement" AS ENUM('encaissement', 'remboursement');--> statement-breakpoint
ALTER TYPE "public"."statut_reservation" ADD VALUE 'a_payer';--> statement-breakpoint
ALTER TYPE "public"."type_message" ADD VALUE 'remboursement';--> statement-breakpoint
CREATE TABLE "paiements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"sens" "sens_paiement" NOT NULL,
	"etat" "etat_paiement" NOT NULL,
	"montant_centimes" integer NOT NULL,
	"moyen" "moyen_paiement",
	"fournisseur" "fournisseur_paiement" NOT NULL,
	"reference" text DEFAULT '' NOT NULL,
	"motif" text DEFAULT '' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"regle_le" timestamp with time zone,
	CONSTRAINT "paiements_montant" CHECK ("paiements"."montant_centimes" > 0)
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "paiement_compte" text;--> statement-breakpoint
ALTER TABLE "offres" ADD COLUMN "mode_paiement" "mode_paiement" DEFAULT 'sur_place' NOT NULL;--> statement-breakpoint
ALTER TABLE "offres" ADD COLUMN "acompte_pourcent" integer;--> statement-breakpoint
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "paiements" ADD CONSTRAINT "paiements_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paiements_reservation_idx" ON "paiements" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "paiements_cave_regle_idx" ON "paiements" USING btree ("cave_id","regle_le");--> statement-breakpoint
-- Cloisonnement (D-040) : une cave ne voit jamais les paiements d'une autre.
ALTER TABLE paiements ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE paiements FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY paiements_cave ON paiements USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON paiements TO encave_app;
