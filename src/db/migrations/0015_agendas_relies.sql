CREATE TYPE "public"."erreur_agenda" AS ENUM('adresse', 'introuvable', 'refusee', 'trop_lent', 'trop_gros', 'pas_un_agenda', 'indisponible');--> statement-breakpoint
CREATE TABLE "agendas_externes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"url" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"derniere_tentative" timestamp with time zone,
	"derniere_lecture_ok" timestamp with time zone,
	"derniere_erreur" "erreur_agenda",
	"nb_evenements" integer DEFAULT 0 NOT NULL,
	"tronque" boolean DEFAULT false NOT NULL,
	"verrou_jusqua" timestamp with time zone,
	CONSTRAINT "agendas_externes_url_unique" UNIQUE("cave_id","url"),
	CONSTRAINT "agendas_externes_nom" CHECK (char_length("agendas_externes"."nom") between 1 and 80),
	CONSTRAINT "agendas_externes_url" CHECK (char_length("agendas_externes"."url") <= 2048)
);
--> statement-breakpoint
CREATE TABLE "evenements_externes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"agenda_id" uuid NOT NULL,
	"uid" text NOT NULL,
	"debut" timestamp with time zone NOT NULL,
	"fin" timestamp with time zone NOT NULL,
	"journee_entiere" boolean DEFAULT false NOT NULL,
	"titre" text,
	CONSTRAINT "evenements_externes_unique" UNIQUE("agenda_id","uid","debut"),
	CONSTRAINT "evenements_externes_fin" CHECK ("evenements_externes"."fin" >= "evenements_externes"."debut")
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "flux_jeton" text DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "agendas_externes" ADD CONSTRAINT "agendas_externes_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evenements_externes" ADD CONSTRAINT "evenements_externes_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "evenements_externes" ADD CONSTRAINT "evenements_externes_agenda_id_agendas_externes_id_fk" FOREIGN KEY ("agenda_id") REFERENCES "public"."agendas_externes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "evenements_externes_cave_debut_idx" ON "evenements_externes" USING btree ("cave_id","debut");--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_fluxJeton_unique" UNIQUE("flux_jeton");--> statement-breakpoint
-- Cloisonnement (D-040) : une cave ne voit jamais les agendas reliés ni les rendez-vous d'une autre.
ALTER TABLE agendas_externes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE agendas_externes FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY agendas_externes_cave ON agendas_externes USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE evenements_externes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE evenements_externes FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY evenements_externes_cave ON evenements_externes USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON agendas_externes, evenements_externes TO encave_app;
