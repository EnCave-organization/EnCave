/**
 * Ouvre une vraie cave dans EnCave, avec son premier propriétaire (D-075). Lancé par Claude, jamais par Sam.
 *
 * pnpm cave:creer --slug gilliard --nom "Cave Gilliard" --adresse "Rue …, 1950 Sion" \
 *   --email bonjour@cave.ch --proprietaire "Prénom Nom" --proprietaire-email prenom@cave.ch
 *
 * La personne se connecte ensuite sur /connexion avec son adresse : un code lui arrive par e-mail
 * (seulement quand les envois sont ouverts, D-064).
 */
import { parseArgs } from "node:util";
import { avecCave, connecter } from "./client";
import { fichePourCreation } from "./registre";
import { caves, membres } from "./schema";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { emailValide, normaliserEmail } from "@/domaine/connexion/regles";

const { values: a } = parseArgs({
  options: {
    registre: { type: "string" },
    slug: { type: "string" },
    nom: { type: "string" },
    adresse: { type: "string" },
    email: { type: "string" },
    telephone: { type: "string" },
    proprietaire: { type: "string" },
    "proprietaire-email": { type: "string" },
  },
});

const manque = ["slug", "nom", "adresse", "email", "proprietaire", "proprietaire-email"].filter((k) => !a[k as keyof typeof a]);
if (manque.length) {
  console.error(`Il manque : ${manque.map((m) => `--${m}`).join(", ")}`);
  process.exit(1);
}
if (!/^[a-z0-9-]+$/.test(a.slug!) || !emailValide(a.email!) || !emailValide(a["proprietaire-email"]!)) {
  console.error("Adresse de la cave (slug : minuscules, chiffres, tirets) ou e-mail invalide.");
  process.exit(1);
}
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL manque.");
  process.exit(1);
}
async function principal() {
  const b = connecter(url!);
  const id = crypto.randomUUID();
  await avecCave(
    id,
    async (tx) => {
      await tx.insert(caves).values({
        id,
        slug: a.slug!,
        validation: "validee",
        registreSlug: await fichePourCreation(tx, a.slug!, a.nom!, a.registre),
        nom: a.nom!,
        adresse: a.adresse!,
        email: normaliserEmail(a.email!),
        telephone: a.telephone ?? null,
        ...REGLAGES_DEPART_CAVE,
      });
      await tx.insert(membres).values({ caveId: id, email: normaliserEmail(a["proprietaire-email"]!), nom: a.proprietaire!, role: "proprietaire" });
    },
    b,
  );
  await b.$client.end();
  console.log(`Cave « ${a.nom} » ouverte : /cave/${a.slug}. Propriétaire : ${a["proprietaire-email"]}.`);
}

principal().catch((e) => {
  console.error("Ouverture de la cave : échec.", e);
  process.exit(1);
});
