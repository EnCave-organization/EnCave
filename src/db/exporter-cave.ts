/** `pnpm cave:exporter <slug> <dossier>` : un fichier JSON par table de la cave, hors du dépôt. */
import { connecter } from "./client";
import { exporterCave } from "./donnees-cave";

async function principal() {
  const [slug, dossier, ...reste] = process.argv.slice(2);
  if (!slug || !dossier || slug.startsWith("-") || reste.length) throw new Error("Usage : pnpm cave:exporter <slug> <dossier hors du dépôt>");
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    const r = await exporterCave(slug, dossier, { b });
    console.table(r.lignes);
    console.log(`Export écrit dans ${r.dossier}. Il contient des données personnelles : remets-le à la cave, puis supprime-le.`);
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
