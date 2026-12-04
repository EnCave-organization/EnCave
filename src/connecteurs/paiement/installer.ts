/**
 * E8 — Au build de production (`pnpm build`), l'adresse des avis de Stripe est créée ou remise à jour (D-083).
 * Rien sans clé Stripe, rien hors production (les aperçus n'existent pas, D-044). Idempotent : sans effet s'il est déjà là.
 * Aucun secret n'est affiché : on ne garde pas le secret de signature, les avis sont relus chez Stripe.
 * Une erreur ici n'arrête jamais le build : les paiements simulés continuent, et on le voit dans le journal du build.
 */
import { configPaiement } from "./prestataire";
import { installerWebhook } from "./stripe";

async function main() {
  const config = configPaiement();
  const hote = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (config.mode === "simulation" || !config.cle) return console.log("Stripe : pas de clé, paiements simulés.");
  if (process.env.VERCEL_ENV !== "production" || !hote) return console.log("Stripe : hors production, avis non installés.");
  const url = `${(process.env.ENCAVE_ADRESSE?.trim() || `https://${hote}`).replace(/\/+$/, "")}/api/paiement/stripe`;
  const r = await installerWebhook(url);
  console.log(`Stripe (${config.mode}) : adresse des avis ${r === "cree" ? "créée" : r === "mis_a_jour" ? "mise à jour" : "déjà en place"} (${url}).`);
}

main().catch((e) => console.error("Stripe : installation des avis impossible.", e instanceof Error ? e.message : e));
