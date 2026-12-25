-- Mieux vaut un build à relancer qu’un site qui attend derrière un verrou (comme 0026).
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
ALTER TABLE "reservations" ADD COLUMN "vue_le" timestamp with time zone;--> statement-breakpoint

-- Rien d'ancien ne devient « nouvelle » : les deux dates sont égales, et le bilan reconnaît ainsi ces lignes.
-- `reservations` est cloisonnée de force : sans cave choisie, l'écriture ne toucherait aucune ligne, sans erreur (modèle : 0023).
SET LOCAL ROLE encave_app;--> statement-breakpoint
DO $$
DECLARE
  cave uuid;
BEGIN
  FOR cave IN SELECT id FROM caves LOOP
    PERFORM set_config('app.cave_id', cave::text, true);
    UPDATE reservations SET vue_le = creee_le WHERE cave_id = cave AND vue_le IS NULL;
  END LOOP;
  PERFORM set_config('app.cave_id', '', true);
END
$$;--> statement-breakpoint
RESET ROLE;
