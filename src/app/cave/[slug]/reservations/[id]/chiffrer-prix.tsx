"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { AttenteEnvoi } from "@/composants/attente";
import { rendreMessageVisiteur, type DonneesMessage } from "@/domaine/notifications/regles";
import { formaterChf } from "@/domaine/offres/format";
import { MESSAGES_RESERVATION, MONTANT_MAX_CENTIMES, montantReservation, prixDevis, type OptionReservee } from "@/domaine/reservations/regles";

type Apercu = Omit<DonneesMessage, "type" | "modePrix" | "montantCentimes" | "personnes" | "details">;

/** Même total, même modèle et même langue que le message préparé à l’enregistrement. */
export function ChiffrerPrix({ personnes, depart, options, apercu }: {
  personnes: number;
  depart: number | null;
  options: OptionReservee[];
  apercu?: Apercu;
}) {
  const [texte, setTexte] = useState(depart ? String(depart) : "");
  const { pending } = useFormStatus();
  const prixCentimes = prixDevis(texte);
  const montantCentimes = montantReservation({ modePrix: "sur_devis", prixCentimes: null, prixEnfantCentimes: null }, personnes, 0, options, prixCentimes);
  const valide = montantCentimes !== null && montantCentimes <= MONTANT_MAX_CENTIMES;
  const erreur = !valide && !!texte;
  const message = valide && apercu && rendreMessageVisiteur({
    ...apercu, type: "devis", modePrix: "sur_devis", personnes, montantCentimes, details: { prixCentimes, montantCentimes },
  });
  return (
    <>
      <div className="chiffrer">
        <label className="ec-field">
          <span className="ec-label">Prix par personne</span>
          <span className="chiffrer-champ">
            <input className="ec-input" name="prix" inputMode="decimal" required value={texte} onChange={e => setTexte(e.target.value)}
              aria-invalid={erreur} aria-describedby="chiffrer-total" />
            <span className="chiffrer-unite" aria-hidden="true">CHF</span>
          </span>
        </label>
        <p className="chiffrer-total" id="chiffrer-total" aria-live="polite">
          <span className="muted">{personnes} {personnes > 1 ? "personnes" : "personne"}</span>
          <strong>{valide ? `${formaterChf(montantCentimes)} au total` : erreur ? MESSAGES_RESERVATION.prix : "Total à calculer"}</strong>
        </p>
      </div>
      {message && (
        <section className="apercu-devis" aria-label="Aperçu du message" lang={apercu.langue}>
          <strong>{message.sujet}</strong>
          <p>{message.texte}</p>
        </section>
      )}
      <div className="sh-foot">
        <button type="submit" className="ec-btn ec-btn--primary" disabled={!valide || pending}>
          {pending ? "Enregistrement…" : apercu ? "Envoyer le prix au visiteur" : "Enregistrer le prix"}
        </button>
        <AttenteEnvoi />
      </div>
    </>
  );
}
