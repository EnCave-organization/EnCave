/** `pnpm cave:bilan <slug> <AAAA-MM>` : les chiffres du mois d'une cave, sans nom de visiteur. Lecture seule, rien n'est envoyé. */
import { estMois } from "@/domaine/bilan/regles";
import { bilanDuMois } from "./bilan";
import { connecter } from "./client";

async function principal() {
  const [slug, mois, ...reste] = process.argv.slice(2);
  if (!slug || !mois || !estMois(mois) || reste.length) throw new Error("Usage : pnpm cave:bilan <slug> <AAAA-MM>, par exemple pnpm cave:bilan trois-murets 2027-01");
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    console.log((await bilanDuMois(slug, mois, { b })).texte);
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
