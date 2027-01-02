import type { Instrumentation } from "next";
import { SESSION_FINIE } from "@/domaine/connexion/choix";
import { dejaSignalee, ecranDe, estDuBruit, REGLAGES } from "@/lib/erreurs/evenement";

/** Une session finie est un refus voulu : l'écran propose de se reconnecter (`exigerAccesAction`). */
const voulue = (e: unknown) => !!e && typeof e === "object" && "digest" in e && e.digest === SESSION_FINIE;

/** Next n'attend pas ce crochet pour répondre, et Vercel gèle la fonction une fois la réponse partie : on lui demande de finir l'envoi. */
function garderEnVie(envoi: Promise<void>) {
  const vercel = (globalThis as unknown as Record<symbol, { get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined } | undefined>)[Symbol.for("@vercel/request-context")];
  vercel?.get?.()?.waitUntil?.(envoi);
}

/** Une page, une action ou une route qui plante sur le serveur. Sans `NEXT_PUBLIC_SENTRY_DSN`, rien ne se charge et rien ne part. */
export const onRequestError: Instrumentation.onRequestError = async (erreur, requete, contexte) => {
  // L'import reste derrière cette condition : Next construit aussi ce fichier pour « edge », où le client de Node n'existe pas.
  if (process.env.NEXT_RUNTIME === "nodejs" && REGLAGES.dsn) {
    const ecran = ecranDe(requete.path);
    if (voulue(erreur) || estDuBruit(erreur) || dejaSignalee(erreur, ecran)) return;
    const envoi = import("@/lib/erreurs/serveur")
      .then(({ envoyer }) => envoyer(erreur, ecran, `serveur, ${contexte.routeType}`))
      .catch((e: unknown) => console.error("Sentry : erreur pas signalée.", e instanceof Error ? e.name : "erreur"));
    garderEnVie(envoi);
    await envoi;
  }
};
