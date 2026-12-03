"use client";
import { useActionState } from "react";
import { AttenteEnvoi } from "@/composants/attente";
import { annuler, type EtatFormulaire } from "../../actions";

/** E3.7 — Le motif est obligatoire : il est noté dans l'historique et dit au visiteur. */
export function FormulaireAnnulation({ slug, id, motifs, refus, prevenu, retour }: { slug: string; id: string; motifs: readonly string[]; refus: boolean; prevenu: string; retour: string }) {
  const [etat, envoyer] = useActionState<EtatFormulaire, FormData>(annuler.bind(null, slug, id), {});
  return (
    <form action={envoyer} className="ec-card form" aria-label={refus ? "Refuser la demande" : "Annuler la réservation"}>
      <fieldset className="ec-field">
        <legend className="ec-label">Motif</legend>
        <div className="chips">
          {motifs.map((m) => (
            <label key={m} className="ec-chip">
              <input type="radio" name="motif" value={m} required />
              {m}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="ec-field">
        <span className="ec-label">Un mot pour le visiteur (facultatif)</span>
        <textarea className="ec-input" name="mot" rows={3} placeholder="Il sera ajouté au message d'annulation, dans sa langue." />
      </label>
      <p className="quiet">{prevenu} Les places sont libérées. Cette action ne se rattrape pas.</p>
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
          {refus ? "Refuser et prévenir le visiteur" : "Annuler et prévenir le visiteur"}
        </button>
        <AttenteEnvoi />
      </div>
    </form>
  );
}
