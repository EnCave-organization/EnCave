-- Retrait de l'ancienne copie du jeton d'agenda, accepté par Sam le 25.12.2026 (D-142 ; plan `corrections-pilote`, PR 9).
-- Écrit à la main : la colonne n'est plus dans `schema.ts` depuis la migration 0025. Le code en ligne ne la lit déjà plus.
-- `caves` est lue par toutes les pages : mieux vaut un build à relancer qu'un site qui attend derrière un verrou.
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
DROP TRIGGER flux_jeton_vers_table ON caves;--> statement-breakpoint
DROP TRIGGER flux_jeton_vers_caves ON flux_jetons;--> statement-breakpoint
DROP FUNCTION flux_jeton_vers_table();--> statement-breakpoint
DROP FUNCTION flux_jeton_vers_caves();--> statement-breakpoint
-- C'est irréversible : si un seul jeton manque ou diffère dans la table, tout s'annule et rien n'est retiré.
-- Le cloisonnement s'impose aussi au propriétaire : levé le temps de comparer, dans la même transaction.
ALTER TABLE flux_jetons NO FORCE ROW LEVEL SECURITY;--> statement-breakpoint
DO $$
BEGIN
  IF EXISTS (SELECT FROM caves c LEFT JOIN flux_jetons f ON f.cave_id = c.id WHERE f.jeton IS DISTINCT FROM c.flux_jeton) THEN
    RAISE EXCEPTION 'flux_jetons ne porte pas le jeton de chaque cave : la colonne caves.flux_jeton reste';
  END IF;
END $$;--> statement-breakpoint
ALTER TABLE flux_jetons FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE caves DROP COLUMN flux_jeton;
