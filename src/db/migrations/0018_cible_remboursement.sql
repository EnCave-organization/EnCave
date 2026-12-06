-- Audit n° 6 : un remboursement Stripe retient le paiement qu'il rend.
ALTER TABLE "paiements" ADD COLUMN "cible" text DEFAULT '' NOT NULL;
