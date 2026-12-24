import { connecter } from "./client";
import { deciderInscription, inscriptionsEnAttente } from "./validation";

async function principal() {
  const [slug, option, ...reste] = process.argv.slice(2);
  const liste = slug === "--attente" && option === undefined;
  if (!slug || (!liste && slug.startsWith("-")) || (option !== undefined && option !== "--refuser") || reste.length) {
    throw new Error("Usage : pnpm cave:valider <slug> [--refuser]");
  }
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    if (liste) {
      console.table(await inscriptionsEnAttente(b));
      return;
    }
    const decision = option ? "refusee" : "validee";
    if (!(await deciderInscription(slug, decision, b))) throw new Error("Aucune inscription en attente pour cette cave.");
    console.log(slug, option ? "refusée, fiche libérée." : "validée et publiée.");
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
