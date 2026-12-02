CREATE TYPE "public"."confirmation" AS ENUM('immediate', 'par_la_cave');--> statement-breakpoint
CREATE TYPE "public"."etat_texte" AS ENUM('a_relire', 'relu');--> statement-breakpoint
CREATE TYPE "public"."langue" AS ENUM('fr', 'de', 'en');--> statement-breakpoint
CREATE TYPE "public"."mode_prix" AS ENUM('par_personne', 'forfait_groupe', 'gratuit', 'sur_devis');--> statement-breakpoint
CREATE TYPE "public"."statut_offre" AS ENUM('brouillon', 'publiee');--> statement-breakpoint
CREATE TYPE "public"."type_offre" AS ENUM('degustation', 'visite', 'evenement', 'groupe', 'forfait');--> statement-breakpoint
CREATE TABLE "caves" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nom" text NOT NULL,
	"adresse" text NOT NULL,
	"langues" "langue"[] NOT NULL,
	"offre_type_defaut" "type_offre" NOT NULL,
	"offre_mode_prix_defaut" "mode_prix" NOT NULL,
	"offre_duree_minutes_defaut" integer,
	"offre_personnes_min_defaut" integer NOT NULL,
	"offre_personnes_max_defaut" integer NOT NULL,
	"offre_confirmation_defaut" "confirmation" NOT NULL,
	"offre_delai_min_heures_defaut" integer NOT NULL,
	"offre_annulation_heures_defaut" integer NOT NULL,
	"age_max_enfant" integer NOT NULL,
	"creee_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "caves_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "journal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"objet" text NOT NULL,
	"objet_id" uuid NOT NULL,
	"action" text NOT NULL,
	"auteur" text,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offre_options" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"prix_centimes" integer NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offre_textes" (
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"langue" "langue" NOT NULL,
	"titre" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"etat" "etat_texte" NOT NULL,
	CONSTRAINT "offre_textes_offre_id_langue_pk" PRIMARY KEY("offre_id","langue")
);
--> statement-breakpoint
CREATE TABLE "offres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"type" "type_offre" NOT NULL,
	"statut" "statut_offre" DEFAULT 'brouillon' NOT NULL,
	"archivee_le" timestamp with time zone,
	"mode_prix" "mode_prix" NOT NULL,
	"prix_centimes" integer,
	"prix_enfant_centimes" integer,
	"duree_minutes" integer,
	"personnes_min" integer NOT NULL,
	"personnes_max" integer NOT NULL,
	"langues_parlees" "langue"[] NOT NULL,
	"langues_publiees" "langue"[] NOT NULL,
	"confirmation" "confirmation" NOT NULL,
	"delai_min_heures" integer NOT NULL,
	"annulation_gratuite_heures" integer NOT NULL,
	"lieu" text DEFAULT '' NOT NULL,
	"infos_pratiques" text DEFAULT '' NOT NULL,
	"creee_le" timestamp with time zone DEFAULT now() NOT NULL,
	"modifiee_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "journal" ADD CONSTRAINT "journal_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_options" ADD CONSTRAINT "offre_options_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_options" ADD CONSTRAINT "offre_options_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_textes" ADD CONSTRAINT "offre_textes_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_textes" ADD CONSTRAINT "offre_textes_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offres" ADD CONSTRAINT "offres_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "journal_objet_idx" ON "journal" USING btree ("cave_id","objet","objet_id");--> statement-breakpoint
CREATE INDEX "offre_options_offre_idx" ON "offre_options" USING btree ("offre_id");--> statement-breakpoint
CREATE INDEX "offres_cave_idx" ON "offres" USING btree ("cave_id");