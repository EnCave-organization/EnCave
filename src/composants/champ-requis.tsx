"use client";
import { useEffect, useRef } from "react";

/** Fait refuser l'envoi tant que rien n'est choisi, et retire le message « à remplir » dès que c'est fait (`ValidationDouce`). */
export function ChampRequis({ valeur }: { valeur: string }) {
  const champ = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (valeur) champ.current?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [valeur]);
  return <input ref={champ} className="sd-requis" tabIndex={-1} aria-hidden="true" required value={valeur} onChange={() => {}} />;
}
