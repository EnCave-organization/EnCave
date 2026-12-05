CREATE TYPE "public"."origine_cave" AS ENUM('manuelle', 'inscription');--> statement-breakpoint
CREATE TABLE "limites_acces" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" text NOT NULL,
	"empreinte" text NOT NULL,
	"le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modeles_offre" (
	"position" smallint PRIMARY KEY NOT NULL,
	"type" "type_offre" NOT NULL,
	"mode_disponibilite" "mode_disponibilite" NOT NULL,
	"titre" text NOT NULL,
	"prix_centimes" integer NOT NULL,
	"duree_minutes" integer NOT NULL,
	"places" integer NOT NULL,
	"jours_proposes" smallint[] DEFAULT '{}'::smallint[] NOT NULL,
	"heures_proposees" text[] DEFAULT '{}'::text[] NOT NULL,
	"actif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "registre_caves" (
	"slug" text PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"commune" text NOT NULL,
	"site" text,
	"langues" "langue"[] DEFAULT '{}'::langue[] NOT NULL,
	"recherche" text NOT NULL,
	"importe_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "origine" "origine_cave" DEFAULT 'manuelle' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "registre_slug" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "site_web" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "jours_ouverture" smallint[];--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "pas_ouverts" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "liste_masquee_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "lien_copie_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "membres" ADD COLUMN "conditions_acceptees_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "membres" ADD COLUMN "conditions_version" text;--> statement-breakpoint
CREATE INDEX "limites_acces_idx" ON "limites_acces" USING btree ("type","empreinte","le");--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_registre_slug_registre_caves_slug_fk" FOREIGN KEY ("registre_slug") REFERENCES "public"."registre_caves"("slug") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_registreSlug_unique" UNIQUE("registre_slug");--> statement-breakpoint
-- Garde-fous de cohérence : les jours d'ouverture vont de 1 (lundi) à 7 (dimanche).
ALTER TABLE caves ADD CONSTRAINT caves_jours_ouverture CHECK (jours_ouverture IS NULL OR jours_ouverture <@ ARRAY[1,2,3,4,5,6,7]::smallint[]);--> statement-breakpoint
ALTER TABLE modeles_offre ADD CONSTRAINT modeles_offre_jours CHECK (jours_proposes <@ ARRAY[1,2,3,4,5,6,7]::smallint[]);--> statement-breakpoint
-- Le registre et les modèles sont des données publiques en lecture seule : aucun cloisonnement, aucune écriture pour `encave_app`.
GRANT SELECT ON registre_caves, modeles_offre TO encave_app;--> statement-breakpoint
-- Les limites par adresse IP ne regardent aucune cave : le rôle applicatif n'y touche jamais.
REVOKE ALL ON limites_acces FROM encave_app;--> statement-breakpoint
-- Les trois modèles d'offre du premier pas (D-099). Un jour : 1 = lundi … 7 = dimanche.
INSERT INTO modeles_offre (position, type, mode_disponibilite, titre, prix_centimes, duree_minutes, places, jours_proposes, heures_proposees) VALUES
  (1, 'degustation', 'reguliers', 'Dégustation de 5 vins', 2500, 60, 8, '{4,5,6}', '{10:00,16:00}'),
  (2, 'visite', 'reguliers', 'Visite de la cave et dégustation', 3500, 90, 8, '{4,5,6}', '{10:00,16:00}'),
  (3, 'groupe', 'sur_demande', 'Apéro au carnotzet', 4500, 120, 12, '{}', '{}');
