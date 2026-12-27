/**
 * Applique les migrations (src/db/migrations). Lancé au build (`pnpm build`),
 * avec la connexion directe de Neon. Sans base configurée (CI sans base), ne fait rien.
 *
 * Quand `ENCAVE_ENV` est posée, contrôle d'abord les réglages, puis l'étiquette de la base (table `environnement`) :
 * un build ne migre jamais la base de l'autre environnement. Sans `ENCAVE_ENV`, une base déjà étiquetée est refusée.
 */
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { environnement as environnementVoulu, erreursReglages, type Environnement } from "@/lib/environnement";
import { connecter, type Base } from "./client";
import { environnement } from "./schema";

/** Cette base n'est pas celle de l'environnement demandé. */
class MauvaiseBase extends Error {}

const existe = async (b: Base, table: string) => (await b.execute(sql`select to_regclass(${`public.${table}`}) is not null as oui`)).rows[0].oui === true;

async function controlerEtiquette(b: Base, voulu: Environnement | null) {
  const [etiquette] = (await existe(b, "environnement")) ? await b.select().from(environnement) : [];
  if (etiquette && !voulu) {
    throw new MauvaiseBase(`Cette base est étiquetée « ${etiquette.nom} », mais ENCAVE_ENV n'est pas posée. Rien n'a été migré.`);
  }
  if (etiquette && etiquette.nom !== voulu) {
    throw new MauvaiseBase(`Cette base est étiquetée « ${etiquette.nom} », mais ENCAVE_ENV vaut « ${voulu} ». Vérifie DATABASE_URL. Rien n'a été migré.`);
  }
  // Une base inconnue qui a déjà des caves est celle du dev : la production commence sur une base neuve.
  if (!etiquette && voulu === "production" && (await existe(b, "caves")) && (await b.execute(sql`select 1 from caves limit 1`)).rows.length) {
    throw new MauvaiseBase("Cette base n'est pas étiquetée « production » et contient déjà des caves. Vérifie DATABASE_URL. Rien n'a été migré.");
  }
}

export async function migrer(url: string, migrationsFolder = "src/db/migrations", voulu: Environnement | null = null) {
  const b = connecter(url);
  try {
    await controlerEtiquette(b, voulu);
    await migrate(b, { migrationsFolder });
    if (voulu) await b.insert(environnement).values({ nom: voulu }).onConflictDoNothing();
  } finally {
    await b.$client.end();
  }
}

if (process.argv[1]?.endsWith("migrer.ts")) {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  const erreurs = erreursReglages(process.env);
  if (erreurs.length) {
    console.error(["Réglages refusés, la base n'a pas été touchée :", ...erreurs].join("\n- "));
    process.exit(1);
  } else if (!url) {
    console.log("Migrations : aucune base configurée, rien à faire.");
  } else {
    migrer(url, undefined, environnementVoulu())
      .then(() => console.log("Migrations : base à jour."))
      .catch((e) => {
        console.error("Migrations : échec.", e instanceof MauvaiseBase ? e.message : e);
        process.exit(1);
      });
  }
}
