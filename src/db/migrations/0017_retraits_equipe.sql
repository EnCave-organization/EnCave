CREATE TABLE "retraits_equipe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"email" text NOT NULL,
	"retire_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "retraits_equipe" ADD CONSTRAINT "retraits_equipe_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "retraits_equipe_email_idx" ON "retraits_equipe" USING btree ("email","retire_le");--> statement-breakpoint
-- Une cave note un retrait pour elle seule et ne relit rien ; la lecture se fait avec la connexion propriétaire (page « Ouvrir ma cave », après un code juste).
ALTER TABLE retraits_equipe ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE retraits_equipe FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- Lecture ouverte à la connexion propriétaire seulement : `encave_app` n'a aucun droit de lecture sur cette table.
CREATE POLICY retraits_equipe_lecture ON retraits_equipe FOR SELECT USING (true);--> statement-breakpoint
CREATE POLICY retraits_equipe_ecriture ON retraits_equipe FOR INSERT WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT INSERT ON retraits_equipe TO encave_app;
