ALTER TABLE "reservations" ADD COLUMN "annulation_gratuite_heures" integer;--> statement-breakpoint

-- D-049 : même rôle et même cloisonnement que les écritures de l’application.
SET LOCAL ROLE encave_app;--> statement-breakpoint
DO $$
DECLARE
  cave uuid;
BEGIN
  FOR cave IN SELECT id FROM caves LOOP
    PERFORM set_config('app.cave_id', cave::text, true);
    UPDATE reservations AS r
       SET annulation_gratuite_heures = o.annulation_gratuite_heures
      FROM offres AS o
     WHERE r.cave_id = cave AND o.cave_id = r.cave_id AND o.id = r.offre_id;
  END LOOP;
  PERFORM set_config('app.cave_id', '', true);
END
$$;--> statement-breakpoint
RESET ROLE;--> statement-breakpoint

-- L’ancienne application omet la colonne entre la migration et le déploiement.
-- Le déclencheur s’exécute avec les droits de l’appelant, uniquement à la création.
CREATE FUNCTION figer_delai_reservation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  SELECT o.annulation_gratuite_heures INTO STRICT NEW.annulation_gratuite_heures
    FROM offres AS o WHERE o.cave_id = NEW.cave_id AND o.id = NEW.offre_id;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER reservation_delai_avant_insertion
  BEFORE INSERT ON reservations FOR EACH ROW
  WHEN (NEW.annulation_gratuite_heures IS NULL)
  EXECUTE FUNCTION figer_delai_reservation();--> statement-breakpoint
ALTER TABLE reservations ALTER COLUMN annulation_gratuite_heures SET NOT NULL;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "cle_soumission" uuid;--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "issue_soumission" text;--> statement-breakpoint
CREATE UNIQUE INDEX "reservations_soumission_idx" ON "reservations" USING btree ("cave_id","cle_soumission");
