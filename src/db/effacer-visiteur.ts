/** `pnpm cave:effacer-visiteur <slug> <e-mail ou téléphone> [--confirmer]` */
import { connecter } from "./client";
import { effacerVisiteur } from "./donnees-cave";

async function principal() {
  const args = process.argv.slice(2);
  const confirmer = args.includes("--confirmer");
  const [slug, contact, ...reste] = args.filter((a) => a !== "--confirmer");
  if (!slug || !contact || slug.startsWith("-") || reste.length) {
    throw new Error('Usage : pnpm cave:effacer-visiteur <slug> <e-mail ou "téléphone"> [--confirmer]');
  }
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    const r = await effacerVisiteur(slug, contact, { confirmer, b });
    if (!r.visiteurs.length && !r.demandes) {
      console.log("Rien trouvé pour ce contact dans cette cave.");
      return;
    }
    console.table(r.visiteurs);
    console.table(r.reservations);
    console.log(`Demandes : ${r.demandes}. Messages au visiteur : ${r.messages}. Alertes à la cave : ${r.alertes}.`);
    const aVenir = r.reservations.filter((x) => x.aVenir).length;
    if (aVenir) console.log(`Attention : ${aVenir} visite(s) à venir. Après l'effacement, la cave ne peut plus prévenir ni rappeler ce visiteur.`);
    console.log(r.confirme ? "Effacé. Les montants, dates et numéros de réservation restent." : "Rien n'a été modifié. Pour effacer, relance avec --confirmer.");
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
