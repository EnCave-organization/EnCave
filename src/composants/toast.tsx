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

export function Toast({ texte, annuler }: { texte: string; annuler?: React.ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), annuler ? DUREE_MESSAGE_AVEC_ANNULER_MS : DUREE_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [annuler]);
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
