CREATE TYPE "public"."etat_envoi" AS ENUM('a_envoyer', 'en_cours', 'envoye', 'simule', 'bloque', 'echec');--> statement-breakpoint
CREATE TYPE "public"."type_alerte" AS ENUM('nouvelle', 'modification', 'annulation', 'demande', 'resume');--> statement-breakpoint
ALTER TYPE "public"."type_message" ADD VALUE 'rappel';--> statement-breakpoint
CREATE TABLE "messages_cave" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"type" "type_alerte" NOT NULL,
	"reservation_id" uuid,
	"jour" date,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"etat" "etat_envoi" DEFAULT 'a_envoyer' NOT NULL,
	"destinataire" text,
	"sujet" text,
	"erreur" text,
	"tentatives" integer DEFAULT 0 NOT NULL,
	"tente_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"envoye_le" timestamp with time zone,
	CONSTRAINT "messages_cave_resume_jour" UNIQUE("cave_id","type","jour")
);
--> statement-breakpoint
CREATE TABLE "modeles_messages" (
	"cave_id" uuid NOT NULL,
	"type" "type_message" NOT NULL,
	"langue" "langue" NOT NULL,
	"sujet" text NOT NULL,
	"texte" text NOT NULL,
	"modifie_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "modeles_messages_cave_id_type_langue_pk" PRIMARY KEY("cave_id","type","langue")
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "telephone" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "signature" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "alertes" "type_alerte"[] DEFAULT '{nouvelle,modification,annulation,demande,resume}'::type_alerte[] NOT NULL;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "etat" "etat_envoi" DEFAULT 'a_envoyer' NOT NULL;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "destinataire" text;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "sujet" text;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "erreur" text;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "tentatives" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "messages_visiteur" ADD COLUMN "tente_le" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "jeton" text DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') NOT NULL;--> statement-breakpoint
ALTER TABLE "messages_cave" ADD CONSTRAINT "messages_cave_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages_cave" ADD CONSTRAINT "messages_cave_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modeles_messages" ADD CONSTRAINT "modeles_messages_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messages_cave_etat_idx" ON "messages_cave" USING btree ("cave_id","etat");--> statement-breakpoint
CREATE INDEX "messages_visiteur_etat_idx" ON "messages_visiteur" USING btree ("cave_id","etat");--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_jeton_unique" UNIQUE("jeton");--> statement-breakpoint
-- Les messages déjà marqués envoyés le restent ; les autres attendent E4 (garde-fou D-064 : mode essai par défaut).
UPDATE "messages_visiteur" SET "etat" = 'envoye' WHERE "envoye_le" IS NOT NULL;--> statement-breakpoint
-- Cloisonnement par cave, comme 0001, 0004 et 0005 : rôle encave_app, RLS activée et forcée.
GRANT SELECT, INSERT, UPDATE, DELETE ON messages_cave, modeles_messages TO encave_app;--> statement-breakpoint
ALTER TABLE messages_cave ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE messages_cave FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY messages_cave_cave ON messages_cave USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE modeles_messages ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE modeles_messages FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY modeles_messages_cave ON modeles_messages USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
-- Une alerte et sa réservation sont toujours de la même cave.
ALTER TABLE messages_cave ADD CONSTRAINT messages_cave_reservation_cave FOREIGN KEY (reservation_id, cave_id) REFERENCES reservations (id, cave_id) ON DELETE CASCADE;
