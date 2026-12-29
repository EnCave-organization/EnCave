"use client";
import { useEffect, useState } from "react";

/**
 * Le message en bas d'écran (design system : Toast). Il disparaît seul ;
 * avec une action « Annuler », il reste un peu plus longtemps.
 */
/**
 * Combien de temps le message reste affiché, en millisecondes (repris de la maquette, D-048) :
 * assez pour le lire ; plus longtemps quand il propose « Annuler ».
 */
export const DUREE_MESSAGE_MS = 4200;
export const DUREE_MESSAGE_AVEC_ANNULER_MS = 7000;

/** Les paramètres d'adresse qui ne servent qu'à afficher ce message, ou le refus d'avant, réglé par le geste qui l'affiche. */
const PARAMS_MESSAGE = ["fait", "plus", "rf", "refus", "erreur"] as const;

/** `duree` : pour une phrase plus longue à lire. */
export function Toast({ texte, annuler, duree = annuler ? DUREE_MESSAGE_AVEC_ANNULER_MS : DUREE_MESSAGE_MS }: { texte: string; annuler?: React.ReactNode; duree?: number }) {
  const [visible, setVisible] = useState(true);
  // Le message vient de l'adresse (`?fait=…`) : on l'en retire une fois montré, pour qu'il ne revienne pas au rechargement.
  useEffect(() => {
    const u = new URL(window.location.href);
    if (!PARAMS_MESSAGE.some((k) => u.searchParams.has(k))) return;
    for (const k of PARAMS_MESSAGE) u.searchParams.delete(k);
    window.history.replaceState(window.history.state, "", u);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), duree);
    return () => clearTimeout(t);
  }, [duree]);
  if (!visible) return null;
  return (
    <div className="toast is-in" role="status">
      <div className="ec-toast">
        <span>{texte}</span>
        {annuler}
      </div>
    </div>
  );
}
