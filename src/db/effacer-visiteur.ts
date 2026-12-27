/** `pnpm cave:effacer-visiteur <slug> <e-mail ou téléphone> [--inclure=<id,id>] [--confirmer]` */
import { connecter } from "./client";
import { effacerVisiteur } from "./donnees-cave";

async function principal() {
  const args = process.argv.slice(2);
  const confirmer = args.includes("--confirmer");
  const inclure = args.find((a) => a.startsWith("--inclure="))?.slice("--inclure=".length).split(",").filter(Boolean) ?? [];
  const [slug, contact, ...reste] = args.filter((a) => a !== "--confirmer" && !a.startsWith("--inclure="));
  if (!slug || !contact || slug.startsWith("-") || reste.length) {
    throw new Error('Usage : pnpm cave:effacer-visiteur <slug> <e-mail ou "téléphone"> [--inclure=<id,id>] [--confirmer]');
  }
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL manque.");
  const b = connecter(url);
  try {
    const r = await effacerVisiteur(slug, contact, { confirmer, inclure, b });
    if (!r.visiteurs.length && !r.demandes) {
      console.log("Rien trouvé pour ce contact dans cette cave.");
      return;
    }
    console.table(r.visiteurs);
    console.table(r.reservations);
    console.log(`Demandes : ${r.demandes}. Messages au visiteur : ${r.messages}. Alertes à la cave : ${r.alertes}. Accords : ${r.accords}.`);
    for (const x of r.reservations) if (x.avertissement) console.log(`Attention, n° ${x.numero} : ${x.avertissement}. La cave ne pourra plus le prévenir ni le rappeler.`);
    if (r.liees.length) {
      console.log("Fiches probablement liées, NON comprises. Vérifie, puis ajoute --inclure=<id,id> pour les effacer aussi :");
      console.table(r.liees.map((f) => ({ ...f, raisons: f.raisons.join(", ") })));
    }
    console.log(r.confirme ? "Effacé. Les montants, dates et numéros de réservation restent." : "Rien n'a été modifié. Pour effacer, relance avec --confirmer.");
  } finally {
    await b.$client.end();
  }
}

principal().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
