type Etat = "enregistré" | "non enregistré";
export type CacheRdap = Record<string, { etat: Etat; le: number }>;

function delai(valeur: string | null) {
  if (!valeur) return 0;
  return /^\d+$/.test(valeur) ? Number(valeur) * 1000 : Date.parse(valeur) - Date.now() || 0;
}

/** Appels séquentiels. Même après la dernière reprise, le domaine suivant respecte Retry-After. */
export function controleRdap(cache: CacheRdap, lire = fetch, pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))) {
  let attente = 0;
  return async (domaine: string) => {
    const connu = cache[domaine];
    if (connu && Date.now() - connu.le < 24 * 3_600_000) return connu.etat;
    const serveur = domaine.endsWith(".ch") ? "rdap.nic.ch" : "rdap.org";
    for (let essai = 0; essai < 4; essai++) {
      if (attente) await pause(attente);
      attente = 1000;
      try {
        const rep = await lire("https://" + serveur + "/domain/" + encodeURIComponent(domaine), {
          signal: AbortSignal.timeout(10_000),
          // rdap.org refuse (403) l'agent par défaut de Node, et donc tout domaine hors .ch.
          headers: { Accept: "application/rdap+json, application/json", "User-Agent": "registre-domaines/1.0" },
        });
        await rep.body?.cancel();
        if (rep.ok || rep.status === 404) {
          const etat = rep.ok ? "enregistré" : "non enregistré";
          cache[domaine] = { etat, le: Date.now() };
          return etat;
        }
        if (rep.status !== 429 && rep.status < 500) break;
        attente = Math.max(attente, delai(rep.headers.get("Retry-After")));
      } catch {
        // Une erreur réseau n'établit jamais que le domaine est libre.
      }
      attente = Math.max(attente, 2000 * 2 ** essai);
    }
    return "non vérifié" as const;
  };
}
