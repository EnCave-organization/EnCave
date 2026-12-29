-- E2.4 — Prévenir les visiteurs d'une fermeture : le nouveau message, et qui a été prévenu, comment et pour quelle date.
-- Rien n'est changé dans les tables existantes : l'ancien code tourne pendant et après la migration.
-- Mieux vaut un build à relancer qu'un site qui attend derrière un verrou (comme 0029).
SET LOCAL lock_timeout = '3s';--> statement-breakpoint
ALTER TYPE "public"."type_message" ADD VALUE 'fermeture';--> statement-breakpoint
CREATE TABLE "fermetures_prevenus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cave_id" uuid NOT NULL,
	"fermeture_id" uuid NOT NULL,
	"reservation_id" uuid NOT NULL,
	"date" date NOT NULL,
	"moyen" text NOT NULL,
	"message_id" uuid,
	"le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fermetures_prevenus_unique" UNIQUE("fermeture_id","reservation_id"),
	CONSTRAINT "fermetures_prevenus_moyen" CHECK ("fermetures_prevenus"."moyen" in ('email', 'telephone'))
);
--> statement-breakpoint
ALTER TABLE "fermetures_prevenus" ADD CONSTRAINT "fermetures_prevenus_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fermetures_prevenus" ADD CONSTRAINT "fermetures_prevenus_fermeture_id_fermetures_id_fk" FOREIGN KEY ("fermeture_id") REFERENCES "public"."fermetures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fermetures_prevenus" ADD CONSTRAINT "fermetures_prevenus_reservation_id_reservations_id_fk" FOREIGN KEY ("reservation_id") REFERENCES "public"."reservations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fermetures_prevenus" ADD CONSTRAINT "fermetures_prevenus_message_id_messages_visiteur_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages_visiteur"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fermetures_prevenus_reservation_idx" ON "fermetures_prevenus" USING btree ("reservation_id");--> statement-breakpoint
-- Cloisonnement (D-040) : une cave ne voit jamais qui une autre a prévenu.
ALTER TABLE fermetures_prevenus ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE fermetures_prevenus FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY fermetures_prevenus_cave ON fermetures_prevenus USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON fermetures_prevenus TO encave_app;
