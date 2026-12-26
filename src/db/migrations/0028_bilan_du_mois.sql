-- Mieux vaut un build à relancer qu’un site qui attend derrière un verrou (comme 0026).
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
ALTER TYPE "public"."type_alerte" ADD VALUE 'bilan';--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "bilan_du_mois" boolean DEFAULT true NOT NULL;
