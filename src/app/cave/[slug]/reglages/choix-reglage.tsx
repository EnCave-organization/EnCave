"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Feuille } from "@/composants/feuille";

export function ChoixReglage({ titre, children }: { titre: string; children: ReactNode }) {
  const [ouvert, ouvrir] = useState(false);
  return (
    <>
      <button
        type="button"
        className="ec-btn reglages-choix"
        ref={bouton => bouton?.setAttribute("data-pret", "")}
        aria-label={`Réglages : ${titre}`}
        aria-haspopup="dialog"
        aria-expanded={ouvert}
        onClick={() => ouvrir(true)}
      >
        {titre}
        <Icone icone={ChevronDown} />
      </button>
      {ouvert && (
        <Feuille titre="Réglages" boutonFermer="Fermer les réglages" surFermeture={() => ouvrir(false)}>
          <nav className="reglages-liens" aria-label="Rubriques">{children}</nav>
        </Feuille>
      )}
    </>
  );
}
