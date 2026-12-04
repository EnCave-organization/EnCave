"use client";
import { useActionState, useState } from "react";
import { AttenteEnvoi } from "@/composants/attente";
import { MOTIF_ERREUR } from "@/domaine/reservations/choix";
import { annuler, type EtatFormulaire } from "../../actions";

/** E3.7 — Le motif est obligatoire : il est noté dans l'historique et dit au visiteur, sauf une erreur de saisie (D-068). */
export function FormulaireAnnulation({ slug, id, motifs, refus, prevenu, retour, de }: { slug: string; id: string; motifs: readonly string[]; refus: boolean; prevenu: string; retour: string; de?: string | null }) {
  const [etat, envoyer] = useActionState<EtatFormulaire, FormData>(annuler.bind(null, slug, id), {});
  const [motif, setMotif] = useState("");
  const erreur = motif === MOTIF_ERREUR;
  return (
    <form action={envoyer} className="ec-card form" aria-label={refus ? "Refuser la demande" : "Annuler la réservation"}>
      {refus && <input type="hidden" name="refus" value="1" />}
      {de && <input type="hidden" name="de" value={de} />}
      <fieldset className="ec-field">
        <legend className="ec-label">Motif</legend>
        <div className="chips">
          {motifs.map((m) => (
            <label key={m} className="ec-chip">
              <input type="radio" name="motif" value={m} required checked={motif === m} onChange={() => setMotif(m)} />
              {m}
            </label>
          ))}
        </div>
        {!motif && (
          <p className="quiet">
            Choisis un motif. « {MOTIF_ERREUR} » {refus ? "refuse" : "annule"} sans prévenir le visiteur.
          </p>
        )}
      </fieldset>
      {!erreur && (
        <label className="ec-field">
          <span className="ec-label">Un mot pour le visiteur (facultatif)</span>
          <textarea className="ec-input" name="mot" rows={3} placeholder="Il sera ajouté au message d'annulation, dans sa langue." />
        </label>
      )}
      <p className="quiet">
        {erreur ? "Aucun message ne part au visiteur : l'annulation est seulement notée dans l'historique." : prevenu} Les places sont libérées. Cette
        action ne se rattrape pas.
      </p>
      {etat.erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">
            <b>Pas enregistré</b>
            {etat.erreur}
          </span>
        </div>
      )}
      <div className="sh-foot">
        <a className="ec-btn" href={retour}>
          Garder la réservation
        </a>
        <button type="submit" className="ec-btn ec-btn--danger">
          {erreur ? (refus ? "Refuser sans prévenir" : "Annuler sans prévenir") : refus ? "Refuser et prévenir le visiteur" : "Annuler et prévenir le visiteur"}
        </button>
        <AttenteEnvoi />
      </div>
    </form>
  );
}
