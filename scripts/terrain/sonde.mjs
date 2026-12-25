/**
 * Contrôle au démarrage du terrain « cave ordinaire » : demande un vrai code de connexion et attend son e-mail
 * dans le dossier. S'il n'arrive pas, le faux Brevo n'est pas en place et le terrain ne doit pas servir.
 * Usage : node scripts/terrain/sonde.mjs <adresse de l'application> <dossier des courriels>
 */
import { existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const [, , adresse, dossier] = process.argv;
const SONDE = "sonde@example.com";

// Le formulaire part comme sans JavaScript : ses champs cachés désignent l'action du serveur.
const page = await (await fetch(`${adresse}/connexion`)).text();
const corps = new FormData();
for (const [champ] of page.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
  const valeur = (nom) => (champ.match(new RegExp(` ${nom}="([^"]*)"`))?.[1] ?? "").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
  corps.set(valeur("name"), valeur("value"));
}
corps.set("email", SONDE);
const reponse = await fetch(`${adresse}/connexion`, { method: "POST", body: corps, redirect: "manual", headers: { origin: adresse, "x-forwarded-for": "192.0.2.1" } });

for (let essai = 0; essai < 50; essai++) {
  const recu = existsSync(dossier) && readdirSync(dossier).find((f) => !f.startsWith(".") && f.includes(SONDE));
  if (recu) {
    rmSync(join(dossier, recu));
    process.exit(0);
  }
  await new Promise((r) => setTimeout(r, 200));
}
console.error(`Le code de la sonde n'est pas arrivé dans ${dossier} (réponse ${reponse.status}, ${reponse.headers.get("location") ?? "sans renvoi"}).`);
process.exit(1);
