CREATE TABLE "offre_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"offre_id" uuid NOT NULL,
	"cave_id" uuid NOT NULL,
	"url" text NOT NULL,
	"position" integer NOT NULL,
	"ajoutee_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "offre_photos" ADD CONSTRAINT "offre_photos_offre_id_offres_id_fk" FOREIGN KEY ("offre_id") REFERENCES "public"."offres"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "offre_photos" ADD CONSTRAINT "offre_photos_cave_id_caves_id_fk" FOREIGN KEY ("cave_id") REFERENCES "public"."caves"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "offre_photos_offre_idx" ON "offre_photos" USING btree ("offre_id");--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON offre_photos TO encave_app;--> statement-breakpoint
ALTER TABLE offre_photos ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE offre_photos FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY offre_photos_cave ON offre_photos USING (cave_id = cave_courante()) WITH CHECK (cave_id = cave_courante());--> statement-breakpoint
ALTER TABLE offre_photos ADD CONSTRAINT offre_photos_offre_cave FOREIGN KEY (offre_id, cave_id) REFERENCES offres (id, cave_id) ON DELETE CASCADE;
