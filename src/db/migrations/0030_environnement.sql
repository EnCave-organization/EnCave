-- L'étiquette de la base, « production » ou « dev » (src/db/migrer.ts). Une table neuve sans lien : aucun verrou sur les autres, pas de lock_timeout.
CREATE TABLE "environnement" (
	"unique_ligne" boolean PRIMARY KEY DEFAULT true NOT NULL,
	"nom" text NOT NULL,
	CONSTRAINT "environnement_une_ligne" CHECK ("environnement"."unique_ligne"),
	CONSTRAINT "environnement_nom" CHECK ("environnement"."nom" in ('production', 'dev'))
);--> statement-breakpoint
-- Comme les codes et les sessions : jamais accessible au rôle applicatif des caves.
REVOKE ALL ON environnement FROM encave_app;
