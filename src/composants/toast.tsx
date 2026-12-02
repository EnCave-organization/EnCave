"use client";
import { useEffect, useState } from "react";

/**
 * Le message en bas d'écran (design system : Toast). Il disparaît seul ;
 * avec une action « Annuler », il reste un peu plus longtemps.
 */
export function Toast({ texte, annuler }: { texte: string; annuler?: React.ReactNode }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setVisible(false), annuler ? 7000 : 4200);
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
