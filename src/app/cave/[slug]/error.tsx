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
  return (
    <div className="erreur-ecran" role="alert">
      <h1 className="title-page">Cet écran n&apos;a pas pu s&apos;afficher</h1>
      <p className="muted">Ce que tu as enregistré avant est gardé. Réessaie : si ça recommence, recharge la page.</p>
      <div className="erreur-acts">
        <button type="button" className="ec-btn ec-btn--primary" onClick={() => retry()}>
          Réessayer
        </button>
        <button type="button" className="ec-btn" onClick={() => window.location.reload()}>
          Recharger la page
        </button>
      </div>
    </div>
  );
}
