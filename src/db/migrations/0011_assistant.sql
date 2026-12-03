CREATE TYPE "public"."canal_demande" AS ENUM('email', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."categorie_demande" AS ENUM('reservation', 'groupe', 'question', 'reclamation', 'presse', 'autre', 'hors_sujet');--> statement-breakpoint
CREATE TYPE "public"."etat_demande" AS ENUM('brouillon', 'a_la_main', 'a_chiffrer', 'envoyee', 'inscrite', 'repondue', 'classee');--> statement-breakpoint
CREATE TABLE "demandes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"canal" "canal_demande" NOT NULL,
	"expediteur_nom" text DEFAULT '' NOT NULL,
	"expediteur_contact" text NOT NULL,
	"sujet" text DEFAULT '' NOT NULL,
	"texte" text NOT NULL,
	"recue_le" timestamp with time zone DEFAULT now() NOT NULL,
	"etat" "etat_demande" NOT NULL,
	"categorie" "categorie_demande",
	"langue" "langue" NOT NULL,
	"analyse" jsonb,
	"raison" text,
	"offre_id" uuid,
	"date" date,
	"heure" text,
	"adultes" integer,
	"enfants" integer,
	"creneaux" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"reponse_sujet" text,
	"reponse" text,
	"reponse_fr" text,
	"validee_par" text,
	"repondu_le" timestamp with time zone,
	"envoi" "etat_envoi",
	"erreur_envoi" text,
	"visiteur_id" uuid,
	"reservation_id" uuid,
	"modifiee_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "demandes_ignorees" (
	"cave_id" uuid NOT NULL,
	"semaine" date NOT NULL,
	"nombre" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "demandes_ignorees_cave_id_semaine_pk" PRIMARY KEY("cave_id","semaine")
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "assistant_actif" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "assistant_automatique" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "demandes" ADD CONSTRAINT "demandes_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demandes" ADD CONSTRAINT "demandes_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demandes" ADD CONSTRAINT "demandes_visiteur_id_visiteurs_id_fk" FOREIGN KEY ("visiteur_id") REFERENCES "public"."visiteurs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demandes" ADD CONSTRAINT "demandes_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "demandes_ignorees" ADD CONSTRAINT "demandes_ignorees_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demandes_cave_idx" ON "demandes" USING btree ("cave_id","etat","recue_le");--> statement-breakpoint
CREATE INDEX "demandes_contact_idx" ON "demandes" USING btree ("cave_id","expediteur_contact");--> statement-breakpoint
-- Cloisonnement (D-040) : une cave ne voit jamais les demandes d'une autre.
ALTER TABLE demandes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE demandes FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY demandes_cave ON demandes USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE demandes_ignorees ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE demandes_ignorees FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY demandes_ignorees_cave ON demandes_ignorees USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON demandes, demandes_ignorees TO encave_app;
