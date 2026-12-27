/**
 * E8 — Au build de production (`pnpm build`), l'adresse des avis de Stripe est créée ou remise à jour (D-083).
 * Rien sans clé Stripe, rien hors production (le dev relit ses paiements au retour du visiteur). Idempotent : sans effet s'il est déjà là.
 * Aucun secret n'est affiché : on ne garde pas le secret de signature, les avis sont relus chez Stripe.
 * Une erreur ici n'arrête jamais le build : les paiements simulés continuent, et on le voit dans le journal du build.
 */
import { adresseApp } from "@/lib/url-site";
import { configPaiement } from "./prestataire";
import { installerWebhook } from "./stripe";

/** Ce que fait l'installation, selon l'environnement ; renvoie la ligne écrite dans le journal du build. */
export async function installerAvis(env: Record<string, string | undefined> = process.env, installer: (url: string) => ReturnType<typeof installerWebhook> = installerWebhook): Promise<string> {
  const config = configPaiement(env);
  if (config.mode === "simulation" || !config.cle) return "Stripe : pas de clé, paiements simulés.";
  if (env.VERCEL_ENV !== "production" || !env.VERCEL_PROJECT_PRODUCTION_URL) return "Stripe : hors production, avis non installés.";
  const url = `${adresseApp(env)}/api/paiement/stripe`;
  const r = await installer(url);
  return `Stripe (${config.mode}) : adresse des avis ${r === "cree" ? "créée" : r === "mis_a_jour" ? "mise à jour" : "déjà en place"} (${url}).`;
}

// Lancé par `pnpm build` (tsx), jamais à l'import par un test.
if (process.argv[1]?.endsWith("installer.ts")) {
  installerAvis()
    .then(console.log)
    .catch((e) => console.error("Stripe : installation des avis impossible.", e instanceof Error ? e.message : e));
}
