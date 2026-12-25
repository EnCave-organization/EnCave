ALTER TABLE "reservations" ADD COLUMN "empreinte_soumission" text;--> statement-breakpoint
CREATE INDEX "reservations_empreinte_idx" ON "reservations" USING btree ("cave_id","empreinte_soumission");