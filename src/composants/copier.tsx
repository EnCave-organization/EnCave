"use client";
/** Copier le code à coller ou l'adresse de la page (E5.1, E5.6). */
import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Icone } from "@/composants/icones";

export function Copier({ texte, libelle, explicite }: { texte: string; libelle: string; explicite?: boolean }) {
  const [fait, setFait] = useState(false);
  return (
    <button
      type="button"
      className="ec-btn"
      aria-label={libelle}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texte);
          setFait(true);
          setTimeout(() => setFait(false), 2000);
        } catch {
          setFait(false);
        }
      }}
    >
      <Icone icone={fait ? Check : Copy} />
      {fait ? "Copié" : explicite ? libelle : "Copier"}
    </button>
  );
}
