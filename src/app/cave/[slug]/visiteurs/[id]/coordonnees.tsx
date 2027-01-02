"use client";
/** E3.5 — Les coordonnées d'un visiteur. Un refus revient dans le formulaire, qui garde la saisie. */
import { useActionState } from "react";
import { AttenteEnvoi } from "@/composants/attente";
import { BandeauCoupure, lireCoupure, type Coupure } from "@/composants/coupure";
import { LANGUES, LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { enregistrerVisiteur, type EtatFormulaire } from "../../reservations/actions";

export function Coordonnees({ slug, visiteur }: { slug: string; visiteur: { id: string; nom: string; email: string | null; telephone: string | null; langue: Langue } }) {
  const [etat, envoyer] = useActionState<EtatFormulaire & { coupure?: Coupure }, FormData>(async (avant, fd) => {
    try {
      return await enregistrerVisiteur(slug, visiteur.id, avant, fd);
    } catch (e) {
      return { coupure: lireCoupure(e) };
    }
  }, {});
  return (
    <form action={envoyer} onReset={(e) => e.preventDefault()} className="form">
      <label className="ec-field">
        <span className="ec-label">Nom</span>
        <input className="ec-input" name="nom" defaultValue={visiteur.nom} required />
      </label>
      <label className="ec-field">
        <span className="ec-label">E-mail</span>
        <input className="ec-input" name="email" type="email" defaultValue={visiteur.email ?? ""} />
      </label>
      <label className="ec-field">
        <span className="ec-label">Téléphone</span>
        <input className="ec-input" name="telephone" type="tel" defaultValue={visiteur.telephone ?? ""} />
      </label>
      <label className="ec-field">
        <span className="ec-label">Langue</span>
        <select className="ec-input" name="langue" defaultValue={visiteur.langue}>
          {LANGUES.map((l) => (
            <option key={l} value={l}>
              {LIBELLES_LANGUE[l]}
            </option>
          ))}
        </select>
      </label>
      {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
      {etat.erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">
            <b>Pas enregistré</b>
            {etat.erreur}
          </span>
        </div>
      )}
      <div className="sh-foot" style={{ marginTop: 0 }}>
        <button type="submit" className="ec-btn">
          Enregistrer
        </button>
        <AttenteEnvoi />
      </div>
    </form>
  );
}
