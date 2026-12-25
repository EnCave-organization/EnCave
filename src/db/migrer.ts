/**
 * Applique les migrations (src/db/migrations). Lancé au build (`pnpm build`),
 * avec la connexion directe de Neon. Sans base configurée (CI sans base), ne fait rien.
 */
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { connecter } from "./client";

export async function migrer(url: string, migrationsFolder = "src/db/migrations") {
  const b = connecter(url);
  try {
    await migrate(b, { migrationsFolder });
  } finally {
    await b.$client.end();
  }
}

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (process.argv[1]?.endsWith("migrer.ts")) {
  if (!url) {
    console.log("Migrations : aucune base configurée, rien à faire.");
  } else {
    migrer(url)
      .then(() => console.log("Migrations : base à jour."))
      .catch((e) => {
        console.error("Migrations : échec.", e);
        process.exit(1);
      });
  }
}
