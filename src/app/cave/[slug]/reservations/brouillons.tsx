"use client";

import { useEffect } from "react";
import { oublierConversations } from "../assistant/memoire";

export const DUREE_BROUILLON = 15 * 60_000;
const prefixe = "reservation:";
export const cleBrouillon = (membre: string, reprise: string) => `${prefixe}${membre}:${reprise}`;

/** sessionStorage disparaît avec l’onglet. La minuterie reprend après chaque navigation complète. */
export function VeilleBrouillons({ deconnexion = false }: { deconnexion?: boolean }) {
  useEffect(() => {
    let minuterie: ReturnType<typeof setTimeout>;
    function nettoyer(tout = false) {
      clearTimeout(minuterie);
      if (tout) oublierConversations();
      let prochain = Infinity;
      try {
        for (const cle of Object.keys(sessionStorage)) {
          if (!cle.startsWith(prefixe)) continue;
          let reste = 0;
          try {
            const { le } = JSON.parse(sessionStorage.getItem(cle) ?? "{}");
            reste = le + DUREE_BROUILLON - Date.now();
          } catch { /* Effacer aussi un brouillon illisible. */ }
          if (!tout && reste > 0 && reste <= DUREE_BROUILLON) prochain = Math.min(prochain, reste);
          else sessionStorage.removeItem(cle);
        }
      } catch { /* Stockage indisponible. */ }
      if (Number.isFinite(prochain)) minuterie = setTimeout(nettoyer, prochain);
    }
    const reprendre = () => nettoyer();
    nettoyer(deconnexion);
    const canal = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("encave-deconnexion") : null;
    if (deconnexion) canal?.postMessage("sortie");
    if (canal) canal.onmessage = () => nettoyer(true);
    window.addEventListener("pageshow", reprendre);
    document.addEventListener("visibilitychange", reprendre);
    return () => {
      clearTimeout(minuterie);
      canal?.close();
      window.removeEventListener("pageshow", reprendre);
      document.removeEventListener("visibilitychange", reprendre);
    };
  }, [deconnexion]);
  return null;
}
