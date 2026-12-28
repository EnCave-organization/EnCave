import type { Instrumentation } from "next";
import { dejaSignalee, ecranDe, estDuBruit, REGLAGES } from "@/lib/erreurs/evenement";

/** Une page, une action ou une route qui plante sur le serveur. Sans `NEXT_PUBLIC_SENTRY_DSN`, rien ne se charge et rien ne part. */
export const onRequestError: Instrumentation.onRequestError = async (erreur, requete, contexte) => {
  if (!REGLAGES.dsn || process.env.NEXT_RUNTIME !== "nodejs") return;
  const ecran = ecranDe(requete.path);
  if (estDuBruit(erreur) || dejaSignalee(erreur, ecran)) return;
  try {
    const { envoyer } = await import("@/lib/erreurs/serveur");
    await envoyer(erreur, ecran, `serveur, ${contexte.routeType}`);
  } catch (e) {
    console.error("Sentry : erreur pas signalée.", e instanceof Error ? e.name : "erreur");
  }
};
