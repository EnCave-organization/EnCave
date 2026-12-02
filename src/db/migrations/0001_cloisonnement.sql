-- Cloisonnement entre caves (référence, section 12 ; D-040).
-- L'application lit et écrit sous le rôle `encave_app`, qui ne contourne pas la RLS.
-- Chaque transaction déclare sa cave : set_config('app.cave_id', <id>, true).
-- Sans cave déclarée, aucune ligne n'est visible (échoue fermé).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'encave_app') THEN
    CREATE ROLE encave_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
END
$$;--> statement-breakpoint
DO $$
BEGIN
  IF NOT pg_has_role(current_user, 'encave_app', 'SET') THEN
    GRANT encave_app TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
  END IF;
END
$$;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO encave_app;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON caves, offres, offre_textes, offre_options TO encave_app;--> statement-breakpoint
GRANT SELECT, INSERT ON journal TO encave_app;--> statement-breakpoint

CREATE FUNCTION cave_courante() RETURNS uuid
  LANGUAGE sql STABLE
  AS $$ SELECT NULLIF(current_setting('app.cave_id', true), '')::uuid $$;--> statement-breakpoint

-- La cave elle-même : son nom et son adresse sont publics (page de réservation).
-- Seule la cave déclarée peut se créer ou se modifier.
ALTER TABLE caves ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE caves FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY caves_lecture ON caves FOR SELECT USING (true);--> statement-breakpoint
CREATE POLICY caves_creation ON caves FOR INSERT WITH CHECK (id = cave_courante());--> statement-breakpoint
CREATE POLICY caves_modification ON caves FOR UPDATE USING (id = cave_courante()) WITH CHECK (id = cave_courante());--> statement-breakpoint

ALTER TABLE offres ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offres FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offres_cave ON offres USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint

ALTER TABLE offre_textes ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offre_textes FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offre_textes_cave ON offre_textes USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint

ALTER TABLE offre_options ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offre_options FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offre_options_cave ON offre_options USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint

ALTER TABLE journal ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE journal FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY journal_cave ON journal USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint

-- Garde-fous de cohérence, en plus des règles du domaine (src/domaine/offres).
ALTER TABLE offres ADD CONSTRAINT offres_personnes CHECK (personnes_min >= 1 AND personnes_max >= personnes_min);--> statement-breakpoint
ALTER TABLE offres ADD CONSTRAINT offres_prix CHECK (coalesce(prix_centimes, 0) >= 0 AND coalesce(prix_enfant_centimes, 0) >= 0);--> statement-breakpoint
ALTER TABLE offres ADD CONSTRAINT offres_delais CHECK (delai_min_heures >= 0 AND annulation_gratuite_heures >= 0);--> statement-breakpoint
ALTER TABLE offre_options ADD CONSTRAINT offre_options_prix CHECK (prix_centimes > 0);--> statement-breakpoint
-- Un texte appartient à la même cave que son offre.
ALTER TABLE offres ADD CONSTRAINT offres_id_cave UNIQUE (id, cave_id);--> statement-breakpoint
ALTER TABLE offre_textes ADD CONSTRAINT offre_textes_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE offre_options ADD CONSTRAINT offre_options_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;
