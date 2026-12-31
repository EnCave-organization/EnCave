-- D-198 : le total annoncé dans la réponse à une demande. Une colonne vide de plus, l'ancien code l'ignore.
-- Mieux vaut un build à relancer qu'un site qui attend derrière un verrou (comme 0032).
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
ALTER TABLE "demandes" ADD COLUMN "montant_annonce_centimes" integer;
