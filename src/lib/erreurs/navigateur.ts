import { codeDe, dejaSignalee, ecranDe, estDuBruit, REGLAGES, sansValeurs } from "./evenement";

/** Une erreur dans le navigateur d'une cave ou d'un visiteur. Sentry se charge seulement à ce moment-là : une page qui marche ne pèse pas plus. */
export async function signaler(erreur: unknown) {
  if (!REGLAGES.dsn) return;
  // Une erreur du serveur arrive ici sans son message, avec un « digest » : le serveur l'a déjà signalée.
  if (erreur && typeof erreur === "object" && "digest" in erreur && erreur.digest) return;
  const ecran = ecranDe(window.location.pathname);
  if (estDuBruit(erreur) || dejaSignalee(erreur, ecran)) return;
  try {
    const { client, portee } = await import("./sentry-navigateur");
    client.captureException(sansValeurs(erreur), undefined, portee({ ecran, origine: "navigateur", code: codeDe(erreur), navigateur: navigateurDe(navigator.userAgent) }));
  } catch {
    // Signaler une erreur ne doit jamais en causer une autre.
  }
}

/** « Safari iPhone » suffit pour rejouer un bug. La signature complète du navigateur ne part pas dans l'événement. */
export function navigateurDe(ua: string): string {
  const nom = /Edg/.test(ua) ? "Edge" : /SamsungBrowser/.test(ua) ? "Samsung" : /Firefox|FxiOS/.test(ua) ? "Firefox" : /Chrome|CriOS/.test(ua) ? "Chrome" : /Safari/.test(ua) ? "Safari" : "Autre";
  const appareil = /iPhone|iPad/.test(ua) ? "iPhone ou iPad" : /Android/.test(ua) ? "Android" : "ordinateur";
  return `${nom}, ${appareil}`;
}
