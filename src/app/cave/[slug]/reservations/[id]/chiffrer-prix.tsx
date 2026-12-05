"use client";

import { useState } from "react";

/**
 * 5.5 — Chiffrer une demande : le prix par personne, avec « CHF » dans le champ, et le total en direct
 * (prix × personnes), pour que la cave voie tout de suite ce que le visiteur recevra.
 */
export function ChiffrerPrix({ personnes, depart }: { personnes: number; depart: number | null }) {
  const [texte, setTexte] = useState(depart ? String(depart) : "");
  const prix = Number(texte.replace(",", "."));
  const total = Number.isFinite(prix) && prix > 0 ? prix * personnes : null;
  return (
    <div className="chiffrer">
      <label className="ec-field">
        <span className="ec-label">Prix par personne</span>
        <span className="chiffrer-champ">
          <input className="ec-input" name="prix" inputMode="decimal" required value={texte} onChange={(e) => setTexte(e.target.value)} aria-describedby="chiffrer-total" />
          <span className="chiffrer-unite" aria-hidden="true">
            CHF
          </span>
        </span>
      </label>
      <p className="chiffrer-total" id="chiffrer-total" aria-live="polite">
        <span className="muted">
          {personnes} {personnes > 1 ? "personnes" : "personne"}
        </span>
        <strong>{total !== null ? `${total.toLocaleString("fr-CH", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} CHF au total` : "Total : à calculer"}</strong>
      </p>
    </div>
  );
}
