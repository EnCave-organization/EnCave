"use client";
/**
 * « Copier le lien » et « Partager » (pas 4 et Aujourd'hui). Le premier geste est noté sur le serveur
 * (`lien_copie_le`) : c'est la mesure de l'hypothèse « premier résultat en moins de 5 minutes ».
 */
import { useState, useTransition } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { copierLien } from "../actions";

export function useCopierLien(slug: string, url: string) {
  const [message, setMessage] = useState("");
  const [, noter] = useTransition();
  const fait = (texte: string) => {
    setMessage(texte);
    noter(async () => {
      await copierLien(slug);
    });
  };
  async function copier() {
    try {
      await navigator.clipboard.writeText(url);
      fait("Lien copié.");
    } catch {
      setMessage("Copie impossible ici : sélectionne le lien et copie-le à la main.");
    }
  }
  async function partager() {
    if (typeof navigator.share !== "function") return copier();
    try {
      await navigator.share({ url, title: "Réserver une visite" });
      fait("Lien partagé.");
    } catch (e) {
      // La personne a fermé la feuille de partage : rien à dire.
      if ((e as Error).name !== "AbortError") await copier();
    }
  }
  return { message, copier, partager };
}

/** Les deux boutons du pas 4. */
export function BoutonsLien({ slug, url }: { slug: string; url: string }) {
  const { message, copier, partager } = useCopierLien(slug, url);
  return (
    <>
      <div className="pas-paire">
        <button type="button" className="ec-btn" onClick={copier}>
          <Icone icone={Copy} />
          Copier le lien
        </button>
        <button type="button" className="ec-btn" onClick={partager}>
          <Icone icone={Share2} />
          Partager
        </button>
      </div>
      <p className="pas-copie" role="status" aria-live="polite">
        {message && <Icone icone={Check} />}
        {message}
      </p>
    </>
  );
}

/** Le bouton de la carte « Ta cave est ouverte aux réservations », dans Aujourd'hui. */
export function BoutonCopierMonLien({ slug, url }: { slug: string; url: string }) {
  const { message, copier } = useCopierLien(slug, url);
  return (
    <>
      <button type="button" className="ec-btn ec-btn--primary" onClick={copier}>
        Copier mon lien
        <Icone icone={message ? Check : Copy} />
      </button>
      <span className="pas-copie" role="status" aria-live="polite">
        {message}
      </span>
    </>
  );
}
