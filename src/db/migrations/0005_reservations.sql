CREATE TYPE "public"."canal" AS ENUM('telephone', 'sur_place', 'email', 'whatsapp', 'site');--> statement-breakpoint
CREATE TYPE "public"."etat_devis" AS ENUM('a_chiffrer', 'envoye', 'accepte');--> statement-breakpoint
CREATE TYPE "public"."statut_reservation" AS ENUM('demandee', 'confirmee', 'annulee_visiteur', 'annulee_cave', 'venue', 'absente');--> statement-breakpoint
CREATE TYPE "public"."type_message" AS ENUM('confirmation', 'modification', 'annulation', 'devis');--> statement-breakpoint
CREATE SEQUENCE "public"."reservations_numero_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "messages_visiteur" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"type" "type_message" NOT NULL,
	"langue" "langue" NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"envoye_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "reservations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"numero" integer DEFAULT nextval('reservations_numero_seq') NOT NULL,
	"cave_id" uuid NOT NULL,
	"offre_id" uuid NOT NULL,
	"visiteur_id" uuid NOT NULL,
	"date" date NOT NULL,
	"heure" text NOT NULL,
	"adultes" integer NOT NULL,
	"enfants" integer DEFAULT 0 NOT NULL,
	"langue" "langue" NOT NULL,
	"canal" "canal" NOT NULL,
	"statut" "statut_reservation" NOT NULL,
	"remarques" text DEFAULT '' NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"montant_centimes" integer,
	"prix_devis_centimes" integer,
	"devis" "etat_devis",
	"forcee" boolean DEFAULT false NOT NULL,
	"motif_annulation" text,
	"tenue_jusqu_au" timestamp with time zone,
	"creee_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifiee_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reservations_numero_unique" UNIQUE("numero"),
	CONSTRAINT "reservations_heure" CHECK ("reservations"."heure" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "reservations_personnes" CHECK ("reservations"."adultes" >= 1 and "reservations"."enfants" >= 0)
);
--> statement-breakpoint
CREATE TABLE "visiteurs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"email" text,
	"telephone" text,
	"langue" "langue" NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Caves existantes : 48 heures (référence, règle E3), modifiable par la cave.
ALTER TABLE "caves" ADD COLUMN "demande_delai_heures" integer;--> statement-breakpoint
UPDATE "caves" SET "demande_delai_heures" = 48;--> statement-breakpoint
ALTER TABLE "caves" ALTER COLUMN "demande_delai_heures" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_demande_delai" CHECK ("demande_delai_heures" >= 1);--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD CONSTRAINT "messages_visiteur_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD CONSTRAINT "messages_visiteur_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_visiteur_id_visiteurs_id_fk" FOREIGN KEY ("visiteur_id") REFERENCES "public"."visiteurs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visiteurs" ADD CONSTRAINT "visiteurs_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_visiteur_reservation_idx" ON "messages_visiteur" USING btree ("reservation_id");--> statement-breakpoint
CREATE INDEX "reservations_creneau_idx" ON "reservations" USING btree ("cave_id","offre_id","date","heure");--> statement-breakpoint
CREATE INDEX "reservations_date_idx" ON "reservations" USING btree ("cave_id","date");--> statement-breakpoint
CREATE INDEX "reservations_visiteur_idx" ON "reservations" USING btree ("visiteur_id");--> statement-breakpoint
CREATE INDEX "visiteurs_cave_idx" ON "visiteurs" USING btree ("cave_id");--> statement-breakpoint
CREATE INDEX "visiteurs_email_idx" ON "visiteurs" USING btree ("cave_id","email");--> statement-breakpoint
CREATE INDEX "visiteurs_telephone_idx" ON "visiteurs" USING btree ("cave_id","telephone");;--> statement-breakpoint
-- Cloisonnement par cave, comme 0001 et 0004 : rôle encave_app, RLS activée et forcée.
GRANT SELECT, INSERT, UPDATE, DELETE ON visiteurs, reservations, messages_visiteur TO encave_app;--> statement-breakpoint
GRANT USAGE ON SEQUENCE reservations_numero_seq TO encave_app;--> statement-breakpoint
ALTER TABLE visiteurs ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE visiteurs FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY visiteurs_cave ON visiteurs USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE reservations ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE reservations FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY reservations_cave ON reservations USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE messages_visiteur ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE messages_visiteur FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY messages_visiteur_cave ON messages_visiteur USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
-- Une réservation, son offre, son visiteur et ses messages sont toujours de la même cave.
ALTER TABLE visiteurs ADD CONSTRAINT visiteurs_id_cave UNIQUE (id, cave_id);--> statement-breakpoint
ALTER TABLE reservations ADD CONSTRAINT reservations_id_cave UNIQUE (id, cave_id);--> statement-breakpoint
ALTER TABLE reservations ADD CONSTRAINT reservations_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id);--> statement-breakpoint
ALTER TABLE reservations ADD CONSTRAINT reservations_visiteur_cave FOREIGN KEY (visiteur_id, cave_id) REFERENCES visiteurs (id, cave_id);--> statement-breakpoint
ALTER TABLE messages_visiteur ADD CONSTRAINT messages_visiteur_reservation_cave FOREIGN KEY (reservation_id, cave_id) REFERENCES reservations (id, cave_id) ON DELETE CASCADE;
