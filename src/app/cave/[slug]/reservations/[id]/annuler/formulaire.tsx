"use client";
import { useActionState, useState } from "react";
import { AttenteEnvoi } from "@/composants/attente";
import { BandeauCoupure, lireCoupure, peutEtreArrive, type Coupure } from "@/composants/coupure";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { MOTIF_ERREUR } from "@/domaine/reservations/choix";
import { Prevenir } from "../../prevenir";
import { annuler, type EtatFormulaire } from "../../actions";

/** E3.7 — Le motif est obligatoire : il est noté dans l'historique et dit au visiteur, sauf une erreur de saisie (D-068). */
export function FormulaireAnnulation({ slug, id, version, telephone, motifs, refus, prevenu, retour, de }: { version: string; telephone?: string | null; slug: string; id: string; motifs: readonly string[]; refus: boolean; prevenu: string; retour: string; de?: string | null }) {
  const [etat, envoyer, envoi] = useActionState<EtatFormulaire & { titre?: string; coupure?: Coupure; apresCoupure?: boolean }, FormData>(async (avant, fd) => {
    const apresCoupure = peutEtreArrive(avant);
    try {
      const suite = await annuler(slug, id, avant, fd);
      // Le premier envoi a pu arriver sans réponse : c'est peut-être lui qui a changé la réservation.
      return apresCoupure && suite?.erreur === MESSAGES_RESERVATION.perimee ? { ...suite, apresCoupure, titre: `${refus ? "Ton refus" : "Ton annulation"} est peut-être déjà ${refus ? "enregistré" : "enregistrée"}.` } : { ...suite, apresCoupure };
    } catch (e) {
      return { coupure: lireCoupure(e), apresCoupure };
    }
  }, {});
  const [motif, setMotif] = useState("");
  const erreur = motif === MOTIF_ERREUR;
  return (
    <form action={envoyer} onReset={(e) => e.preventDefault()} className="ec-card form saisie-reservation" aria-label={refus ? "Refuser la demande" : "Annuler la réservation"}>
      <input type="hidden" name="version" value={version} />
      {!prevenu && <input type="hidden" name="sansEnvoi" value="oui" />}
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
      {!erreur && prevenu && (
        <label className="ec-field">
          <span className="ec-label">Un mot pour le visiteur (facultatif)</span>
          <textarea className="ec-input" name="mot" rows={3} placeholder="Écris en français : il sera ajouté au message tel quel." />
        </label>
      )}
      <p className="quiet">
        {erreur ? "Aucun message ne part au visiteur : l'annulation est seulement notée dans l'historique." : prevenu || <Prevenir telephone={telephone} />} Les places sont libérées. Cette
        action ne se rattrape pas.
      </p>
      {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
      {etat.erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">
            <b>{etat.titre ?? "Pas enregistré"}</b>
            {etat.erreur}
            {etat.erreur === MESSAGES_RESERVATION.perimee && <a className="ec-btn" href={retour}>Recharger la réservation</a>}
          </span>
        </div>
      )}
      <div className="sh-foot">
        <a className="ec-btn" href={retour}>
          Garder la réservation
        </a>
        <button disabled={envoi} type="submit" className="ec-btn ec-btn--danger">
          {envoi ? "Enregistrement…" : erreur ? (refus ? "Refuser sans prévenir" : "Annuler sans prévenir") : !prevenu ? (refus ? "Refuser la demande" : "Annuler la réservation") : refus ? "Refuser et prévenir le visiteur" : "Annuler et prévenir le visiteur"}
        </button>
        <AttenteEnvoi />
      </div>
    </form>
  );
}
