CREATE TYPE "public"."role_membre" AS ENUM('proprietaire', 'bureau', 'accueil');--> statement-breakpoint
CREATE TABLE "codes_connexion" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"empreinte" text NOT NULL,
	"essais" integer DEFAULT 0 NOT NULL,
	"expire_le" timestamp with time zone NOT NULL,
	"utilise_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "membres" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"email" text NOT NULL,
	"nom" text NOT NULL,
	"role" "role_membre" NOT NULL,
	"ajoute_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "membres_cave_email" UNIQUE("cave_id","email")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"empreinte" text NOT NULL,
	"email" text NOT NULL,
	"expire_le" timestamp with time zone NOT NULL,
	"vue_le" timestamp with time zone DEFAULT now() NOT NULL,
	"creee_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_empreinte_unique" UNIQUE("empreinte")
);
--> statement-breakpoint
ALTER TABLE "creneaux_bloques" ALTER COLUMN "par" SET DEFAULT nullif(current_setting('app.auteur', true), '');--> statement-breakpoint
ALTER TABLE "journal" ALTER COLUMN "auteur" SET DEFAULT nullif(current_setting('app.auteur', true), '');--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "demonstration" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "membres" ADD CONSTRAINT "membres_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "codes_connexion_email_idx" ON "codes_connexion" USING btree ("email","cree_le");--> statement-breakpoint
CREATE INDEX "membres_email_idx" ON "membres" USING btree ("email");--> statement-breakpoint
-- Cloisonnement : l'équipe d'une cave ne se lit et ne se modifie que sous sa cave déclarée.
-- Pas de FORCE : la connexion (code, session) lit `membres` par adresse, avec la connexion propriétaire,
-- avant toute cave déclarée. Le rôle applicatif `encave_app`, lui, reste cloisonné.
ALTER TABLE membres ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY membres_cave ON membres USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON membres TO encave_app;--> statement-breakpoint
-- Codes et sessions : jamais accessibles au rôle applicatif des caves.
REVOKE ALL ON codes_connexion, sessions FROM encave_app;
