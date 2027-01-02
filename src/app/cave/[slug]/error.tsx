"use client";
/**
 * Un écran qui plante ne laisse plus une page blanche (retour de Sam, 4.12.2026, après une photo) :
 * le menu de la cave reste, avec un message clair et un bouton pour réessayer.
 */
import { useEffect } from "react";
import { signaler } from "@/lib/erreurs/navigateur";

export default function Erreur({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    void signaler(error);
  }, [error]);
  // Un geste envoyé sans réseau : l'écran n'est pas en panne, et le geste est peut-être passé.
  const reseau = error instanceof TypeError && /fetch|load failed|network/i.test(error.message);
  return (
    <div className="erreur-ecran" role="alert">
      <h1 className="title-page">{reseau ? "Le réseau a coupé" : "Cet écran n'a pas pu s'afficher"}</h1>
      <p className="muted">
        {reseau
          ? "Ton dernier geste n'est pas confirmé. Quand le réseau revient, recharge la page pour voir s'il est passé."
          : "Ce que tu as enregistré avant est gardé. Réessaie : si ça recommence, recharge la page."}
      </p>
      <div className="erreur-acts">
        {!reseau && (
          <button type="button" className="ec-btn ec-btn--primary" onClick={() => retry()}>
            Réessayer
          </button>
        )}
        <button type="button" className={reseau ? "ec-btn ec-btn--primary" : "ec-btn"} onClick={() => window.location.reload()}>
          Recharger la page
        </button>
      </div>
    </div>
  );
}
