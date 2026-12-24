import { connecter } from "./client";
import { deciderInscription, inscriptionsEnAttente } from "./validation";

async function principal() {
  const [slug, option, ...reste] = process.argv.slice(2);
  const liste = slug === "--attente" && option === undefined;
  const aide = [
    "Usage : pnpm cave:valider <slug> [--suspendre | --refuser]",
    "Pour retirer une cave publiée à tort, lance pnpm cave:valider <slug> --suspendre.",
    "Si l’inscription est frauduleuse, lance ensuite pnpm cave:valider <slug> --refuser.",
    "Sans option, tu publies la cave en attente. Pour voir la liste, lance pnpm cave:attente.",
  ].join("\n");
  if (slug === "--help") {
    console.log(aide);
    return;
  }
  if (!slug || (!liste && slug.startsWith("-")) || (option !== undefined && option !== "--refuser" && option !== "--suspendre") || reste.length) {
    throw new Error(aide);
  }
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    if (liste) {
      console.table(await inscriptionsEnAttente(b));
      return;
    }
    const decision = option === "--suspendre" ? "en_attente" : option === "--refuser" ? "refusee" : "validee";
    if (!(await deciderInscription(slug, decision, b))) {
      throw new Error(option === "--suspendre" ? "Aucune cave publiée à suspendre pour cet identifiant." : "Aucune inscription en attente pour cette cave.");
    }
    console.log(slug, { en_attente: "suspendue, en attente de vérification.", refusee: "refusée, fiche libérée.", validee: "validée et publiée." }[decision]);
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
