"use client";
/** E2.6 — Les deux boutons de la page « Agenda relié » qui ont besoin du navigateur : relier (attente) et copier l'adresse du flux. */
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, RefreshCw } from "lucide-react";
import { Icone } from "@/composants/icones";

/** Pendant la lecture d'essai (6 secondes au plus), le bouton dit ce qui se passe. */
export function BoutonRelier() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="ec-btn ec-btn--primary" disabled={pending}>
      {pending ? "Lecture de l'agenda…" : "Relier cet agenda"}
    </button>
  );
}

/**
 * 4.4 — « Synchroniser maintenant » : relit les agendas reliés tout de suite. Pendant la lecture (6 secondes au plus),
 * le bouton le dit et se bloque ; le résultat arrive dans le message en bas d'écran.
 */
export function BoutonSynchroniser({ petit = false }: { petit?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`ec-btn${petit ? " ec-btn--sm" : ""}`} disabled={pending} aria-busy={pending}>
      <span className={pending ? "tourne" : undefined}>
        <Icone icone={RefreshCw} />
      </span>
      {pending ? "Lecture en cours…" : "Synchroniser maintenant"}
    </button>
  );
}

/** Copier l'adresse pour Outlook. Si le navigateur refuse, l'adresse s'affiche dans un champ en lecture seule, déjà sélectionnée. */
export function CopierAdresseFlux({ adresse }: { adresse: string }) {
  const [etat, setEtat] = useState<"repos" | "copie" | "champ">("repos");
  return (
    <div className="agenda-copie">
      <button
        type="button"
        className="ec-btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(adresse);
            setEtat("copie");
            setTimeout(() => setEtat("repos"), 2000);
          } catch {
            setEtat("champ");
          }
        }}
      >
        <Icone icone={etat === "copie" ? Check : Copy} />
        {etat === "copie" ? "Adresse copiée" : "Copier l'adresse pour Outlook"}
      </button>
      {etat === "champ" && (
        <label className="ec-field">
          <span className="ec-label">Adresse du flux, à coller dans Outlook</span>
          <input className="ec-input" readOnly value={adresse} onFocus={(e) => e.currentTarget.select()} autoFocus />
        </label>
      )}
    </div>
  );
}
