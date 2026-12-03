CREATE TYPE "public"."mode_disponibilite" AS ENUM('reguliers', 'dates', 'sur_demande');--> statement-breakpoint
CREATE TABLE "creneaux_bloques" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"date" date NOT NULL,
	"heure" text NOT NULL,
	"motif" text NOT NULL,
	"par" text,
	"bloque_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "creneaux_bloques_unique" UNIQUE("offre_id","date","heure")
);
--> statement-breakpoint
CREATE TABLE "fermetures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"du" date NOT NULL,
	"au" date NOT NULL,
	"motif" text NOT NULL,
	CONSTRAINT "fermetures_plage" CHECK ("fermetures"."au" >= "fermetures"."du")
);
--> statement-breakpoint
CREATE TABLE "offre_dates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"date" date NOT NULL,
	"heure" text NOT NULL,
	CONSTRAINT "offre_dates_unique" UNIQUE("offre_id","date","heure"),
	CONSTRAINT "offre_dates_heure" CHECK ("offre_dates"."heure" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
--> statement-breakpoint
CREATE TABLE "offre_horaires" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"jour" smallint NOT NULL,
	"heure" text NOT NULL,
	CONSTRAINT "offre_horaires_unique" UNIQUE("offre_id","jour","heure"),
	CONSTRAINT "offre_horaires_jour" CHECK ("offre_horaires"."jour" between 1 and 7),
	CONSTRAINT "offre_horaires_heure" CHECK ("offre_horaires"."heure" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
--> statement-breakpoint
CREATE TABLE "offres_incompatibles" (
	"cave_id" uuid NOT NULL,
	"offre_a" uuid NOT NULL,
	"offre_b" uuid NOT NULL,
	CONSTRAINT "offres_incompatibles_offre_a_offre_b_pk" PRIMARY KEY("offre_a","offre_b"),
	CONSTRAINT "offres_incompatibles_ordre" CHECK ("offres_incompatibles"."offre_a" < "offres_incompatibles"."offre_b")
);
--> statement-breakpoint
-- Caves existantes : horizon de 180 jours (D-060), modifiable par la cave. Les nouvelles caves le reçoivent à leur création.
ALTER TABLE "caves" ADD COLUMN "horizon_jours" integer;--> statement-breakpoint
UPDATE "caves" SET "horizon_jours" = 180;--> statement-breakpoint
ALTER TABLE "caves" ALTER COLUMN "horizon_jours" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_horizon" CHECK ("horizon_jours" >= 1);--> statement-breakpoint
-- Offres existantes : la règle modeDisponibiliteParDefaut (src/domaine/calendrier/choix.ts).
ALTER TABLE "offres" ADD COLUMN "mode_disponibilite" "mode_disponibilite";--> statement-breakpoint
UPDATE "offres" SET "mode_disponibilite" = (CASE "type" WHEN 'evenement' THEN 'dates' WHEN 'groupe' THEN 'sur_demande' ELSE 'reguliers' END)::"mode_disponibilite";--> statement-breakpoint
ALTER TABLE "offres" ALTER COLUMN "mode_disponibilite" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "creneaux_bloques" ADD CONSTRAINT "creneaux_bloques_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "creneaux_bloques" ADD CONSTRAINT "creneaux_bloques_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fermetures" ADD CONSTRAINT "fermetures_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_dates" ADD CONSTRAINT "offre_dates_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_dates" ADD CONSTRAINT "offre_dates_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_horaires" ADD CONSTRAINT "offre_horaires_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_horaires" ADD CONSTRAINT "offre_horaires_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offres_incompatibles" ADD CONSTRAINT "offres_incompatibles_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offres_incompatibles" ADD CONSTRAINT "offres_incompatibles_offre_a_offres_id_fk" FOREIGN KEY ("offre_a") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offres_incompatibles" ADD CONSTRAINT "offres_incompatibles_offre_b_offres_id_fk" FOREIGN KEY ("offre_b") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fermetures_cave_idx" ON "fermetures" USING btree ("cave_id");;--> statement-breakpoint
-- Cloisonnement par cave, comme 0001 : rôle encave_app, RLS activée et forcée.
GRANT SELECT, INSERT, UPDATE, DELETE ON offre_horaires, offre_dates, fermetures, creneaux_bloques, offres_incompatibles TO encave_app;--> statement-breakpoint
ALTER TABLE offre_horaires ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offre_horaires FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offre_horaires_cave ON offre_horaires USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE offre_dates ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offre_dates FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offre_dates_cave ON offre_dates USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE fermetures ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE fermetures FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY fermetures_cave ON fermetures USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE creneaux_bloques ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE creneaux_bloques FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY creneaux_bloques_cave ON creneaux_bloques USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE offres_incompatibles ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offres_incompatibles FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offres_incompatibles_cave ON offres_incompatibles USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
-- Chaque ligne appartient à la même cave que son offre (les deux offres pour une paire).
ALTER TABLE offre_horaires ADD CONSTRAINT offre_horaires_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE offre_dates ADD CONSTRAINT offre_dates_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE creneaux_bloques ADD CONSTRAINT creneaux_bloques_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE offres_incompatibles ADD CONSTRAINT offres_incompatibles_a_cave FOREIGN KEY (offre_a, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE offres_incompatibles ADD CONSTRAINT offres_incompatibles_b_cave FOREIGN KEY (offre_b, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;
