CREATE TABLE "flux_jetons" (
	"cave_id" uuid PRIMARY KEY NOT NULL,
	"jeton" text DEFAULT replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "flux_jetons" ADD CONSTRAINT "flux_jetons_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- La colonne `caves.flux_jeton` reste en base, écrit à la main : l'ancien code la lit encore pendant la mise en ligne.
-- Son retrait attend l'accord de Sam (D-142 ; plan `corrections-pilote`, PR 9).
-- D'ici là, ces deux déclencheurs gardent la table et la colonne égales, quel que soit le code qui écrit :
-- une cave créée pendant la bascule garde son lien, et un lien refait ferme l'ancien des deux côtés.
CREATE FUNCTION flux_jeton_vers_table() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO flux_jetons (cave_id, jeton) VALUES (NEW.id, NEW.flux_jeton)
    ON CONFLICT (cave_id) DO UPDATE SET jeton = excluded.jeton, cree_le = now() WHERE flux_jetons.jeton <> excluded.jeton;
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE FUNCTION flux_jeton_vers_caves() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE caves SET flux_jeton = NEW.jeton WHERE id = NEW.cave_id AND flux_jeton <> NEW.jeton;
  RETURN NULL;
END $$;--> statement-breakpoint
CREATE TRIGGER flux_jeton_vers_table AFTER INSERT OR UPDATE OF flux_jeton ON caves
  FOR EACH ROW EXECUTE FUNCTION flux_jeton_vers_table();--> statement-breakpoint
-- Les mêmes jetons : les abonnements d'agenda continuent. Copiés avant le cloisonnement, qui s'impose aussi au propriétaire.
INSERT INTO flux_jetons (cave_id, jeton) SELECT id, flux_jeton FROM caves;--> statement-breakpoint
CREATE TRIGGER flux_jeton_vers_caves AFTER INSERT OR UPDATE OF jeton ON flux_jetons
  FOR EACH ROW EXECUTE FUNCTION flux_jeton_vers_caves();--> statement-breakpoint
-- Cloisonnement (D-040) : le jeton du flux d'une cave n'est lisible que dans sa transaction.
ALTER TABLE flux_jetons ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE flux_jetons FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY flux_jetons_cave ON flux_jetons USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON flux_jetons TO encave_app;
