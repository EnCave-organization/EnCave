/** `pnpm cave:fermer <slug> <dossier hors du dépôt> [--confirmer]` : exporte la cave, puis l'efface. Sans `--confirmer`, liste seulement. */
import { supprimerDossier } from "@/connecteurs/vercel-blob/stockage";
import { connecter } from "./client";
import { aRelancer, fermerCave, texteFermeture } from "./fermeture";

async function principal() {
  const args = process.argv.slice(2);
  const confirmer = args.includes("--confirmer");
  const [slug, dossier, ...reste] = args.filter((a) => a !== "--confirmer");
  if (!slug || !dossier || slug.startsWith("-") || dossier.startsWith("-") || reste.length) throw new Error("Usage : pnpm cave:fermer <slug> <dossier hors du dépôt> [--confirmer]");
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    const f = await fermerCave(slug, dossier, { b, confirmer, supprimerDossier: process.env.BLOB_READ_WRITE_TOKEN ? supprimerDossier : null });
    console.log(texteFermeture(f));
    if (aRelancer(f)) process.exitCode = 1;
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
