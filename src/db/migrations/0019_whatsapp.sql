CREATE TABLE "whatsapp_jetons" (
	"cave_id" uuid PRIMARY KEY NOT NULL,
	"jeton" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "whatsapp_numero_id" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "whatsapp_numero" text;--> statement-breakpoint
ALTER TABLE "caves" ADD COLUMN "whatsapp_compte" text;--> statement-breakpoint
ALTER TABLE "demandes" ADD COLUMN "id_externe" text;--> statement-breakpoint
ALTER TABLE "whatsapp_jetons" ADD CONSTRAINT "whatsapp_jetons_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "demandes_externe_idx" ON "demandes" USING btree ("cave_id","id_externe");--> statement-breakpoint
ALTER TABLE "caves" ADD CONSTRAINT "caves_whatsappNumeroId_unique" UNIQUE("whatsapp_numero_id");--> statement-breakpoint
-- Cloisonnement (D-040) : le jeton WhatsApp d'une cave n'est lisible que dans sa transaction (D-112).
ALTER TABLE whatsapp_jetons ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE whatsapp_jetons FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY whatsapp_jetons_cave ON whatsapp_jetons USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON whatsapp_jetons TO encave_app;
