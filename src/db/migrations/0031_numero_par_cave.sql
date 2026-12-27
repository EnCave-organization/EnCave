-- Un numéro de réservation propre à chaque cave. Aucun numéro déjà donné ne change.
-- L'ancien code sert pendant la migration : aucune réservation n'entre entre la reprise des compteurs et le déclencheur.
-- Le verrou le plus fort dès le début : avec un verrou plus faible, une réservation qui a déjà lu la table et la migration
-- s'attendraient l'une l'autre, et Postgres annulerait l'une des deux.
LOCK TABLE reservations IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
CREATE TABLE "numeros_reservation" (
	"cave_id" uuid PRIMARY KEY NOT NULL,
	"dernier" integer DEFAULT 1001 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "numeros_reservation" ADD CONSTRAINT "numeros_reservation_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
-- Cloisonnement (D-040) : le compteur dit combien de réservations une cave a reçues, elle seule le lit.
ALTER TABLE numeros_reservation ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE numeros_reservation FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY numeros_reservation_cave ON numeros_reservation USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON numeros_reservation TO encave_app;--> statement-breakpoint

-- Chaque cave reprend à son plus grand numéro, une cave déclarée à la fois : en production, le cloisonnement s'impose aussi au
-- propriétaire des tables, qui ne verrait sinon aucune réservation (comme la migration 0023).
SET LOCAL ROLE encave_app;--> statement-breakpoint
DO $$
DECLARE
  cave uuid;
BEGIN
  FOR cave IN SELECT id FROM caves LOOP
    PERFORM set_config('app.cave_id', cave::text, true);
    INSERT INTO numeros_reservation (cave_id, dernier)
      SELECT cave, max(numero) FROM reservations WHERE cave_id = cave HAVING count(*) > 0;
    IF EXISTS (
      SELECT FROM reservations AS r LEFT JOIN numeros_reservation AS n ON n.cave_id = r.cave_id
       WHERE r.cave_id = cave AND (n.dernier IS NULL OR n.dernier < r.numero)
    ) THEN
      RAISE EXCEPTION 'Numéros de réservation : le compteur de la cave % est en retard. Rien n''a été changé.', cave;
    END IF;
  END LOOP;
  PERFORM set_config('app.cave_id', '', true);
END
$$;--> statement-breakpoint
RESET ROLE;--> statement-breakpoint

-- Le numéro se pose ici, avec les droits de l'appelant, quel que soit le code qui écrit. Un numéro fourni est ignoré.
-- La ligne du compteur reste verrouillée jusqu'à la fin de la transaction : ni doublon, ni trou après une annulation.
CREATE FUNCTION numeroter_reservation() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO numeros_reservation AS n (cave_id) VALUES (NEW.cave_id)
    ON CONFLICT (cave_id) DO UPDATE SET dernier = n.dernier + 1
    RETURNING n.dernier INTO STRICT NEW.numero;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER reservation_numero_avant_insertion
  BEFORE INSERT ON reservations FOR EACH ROW
  EXECUTE FUNCTION numeroter_reservation();--> statement-breakpoint
ALTER TABLE "reservations" DROP CONSTRAINT "reservations_numero_unique";--> statement-breakpoint
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_cave_numero_unique" UNIQUE("cave_id","numero");
