ALTER TYPE "public"."type_message" ADD VALUE 'demande_recue';--> statement-breakpoint
CREATE TABLE "accords_nouvelles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"visiteur_id" uuid NOT NULL,
	"reservation_id" uuid,
	"canal" "canal" NOT NULL,
	"texte" text NOT NULL,
	"langue" "langue" NOT NULL,
	"donne_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tentatives_en_ligne" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"cle" text NOT NULL,
	"le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "couleur" text DEFAULT '#8a1c2c' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "logo_url" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "module_delai_min_secondes" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "module_delai_max_minutes" integer DEFAULT 120 NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "module_max_par_visiteur" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "module_max_par_adresse" integer DEFAULT 20 NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "module_fenetre_minutes" integer DEFAULT 60 NOT NULL;--> statement-breakpoint
ALTER TABLE "accords_nouvelles" ADD CONSTRAINT "accords_nouvelles_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accords_nouvelles" ADD CONSTRAINT "accords_nouvelles_visiteur_id_visiteurs_id_fk" FOREIGN KEY ("visiteur_id") REFERENCES "public"."visiteurs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "accords_nouvelles" ADD CONSTRAINT "accords_nouvelles_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tentatives_en_ligne" ADD CONSTRAINT "tentatives_en_ligne_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "accords_nouvelles_visiteur_idx" ON "accords_nouvelles" USING btree ("cave_id","visiteur_id");--> statement-breakpoint
CREATE INDEX "tentatives_en_ligne_cle_idx" ON "tentatives_en_ligne" USING btree ("cave_id","cle","le");--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_couleur" CHECK ("caves"."couleur" ~ '^#[0-9a-fA-F]{6}$');--> statement-breakpoint
-- Cloisonnement par cave, comme 0001 à 0006 : rôle encave_app, RLS activée et forcée.
GRANT SELECT, INSERT, DELETE ON tentatives_en_ligne TO encave_app;--> statement-breakpoint
GRANT SELECT, INSERT ON accords_nouvelles TO encave_app;--> statement-breakpoint
ALTER TABLE tentatives_en_ligne ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE tentatives_en_ligne FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY tentatives_en_ligne_cave ON tentatives_en_ligne USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE accords_nouvelles ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE accords_nouvelles FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY accords_nouvelles_cave ON accords_nouvelles USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
-- Un accord, son visiteur et sa réservation sont toujours de la même cave.
ALTER TABLE accords_nouvelles ADD CONSTRAINT accords_nouvelles_visiteur_cave FOREIGN KEY (visiteur_id, cave_id) REFERENCES visiteurs (id, cave_id) ON DELETE CASCADE;
