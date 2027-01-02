"use client";
/** Pas 1 : les langues, les jours, l'adresse et le téléphone. Un refus rend la saisie telle quelle, avec l'erreur. */
import { useActionState, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { BandeauCoupure, lireCoupure, type Coupure } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { ADRESSE_MAX } from "@/domaine/inscription/choix";
import type { SaisiePas1 } from "@/domaine/inscription/premiers-pas";
import { lireSaisiePas1 } from "@/domaine/inscription/saisie-pas1";
import { enregistrerPasCave, type EtatPasCave } from "../actions";

export function FormulaireCave({ slug, depart }: { slug: string; depart: SaisiePas1 }) {
  const [etat, envoyer] = useActionState<EtatPasCave & { coupure?: Coupure }, FormData>(async (avant, fd) => {
    try {
      return await enregistrerPasCave(slug, avant, fd);
    } catch (e) {
      return { coupure: lireCoupure(e), saisie: lireSaisiePas1(fd) };
    }
  }, {});
  // La validation douce retire l'erreur du champ pendant la frappe : le bloc est refait à chaque réponse, pour qu'un deuxième refus se voie aussi.
  const [reponse, setReponse] = useState({ etat, n: 0 });
  if (reponse.etat !== etat) setReponse({ etat, n: reponse.n + 1 });
  const saisie = etat.saisie ?? depart;
  const erreurs = etat.erreurs ?? {};
  const autre = erreurs.langues ?? erreurs.jours ?? erreurs.adresse;
  return (
    <form action={envoyer} className="form pas-form">
      {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
      {autre && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{autre}</span>
        </div>
      )}
      <fieldset className="ec-field pas-groupe">
        <legend className="ec-label">Langues parlées à l&apos;accueil</legend>
        <div className="jours">
          {LANGUES.map((l) => (
            <label key={l} className="ec-chip">
              <input type="checkbox" name="langues" value={l} defaultChecked={saisie.langues.includes(l)} />
              {LIBELLES_LANGUE[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="ec-field pas-groupe">
        <legend className="ec-label">Jours d&apos;ouverture</legend>
        <div className="jours">
          {JOURS_SEMAINE.map((j) => (
            <label key={j.jour} className="ec-chip">
              <input type="checkbox" name="jours" value={j.jour} defaultChecked={saisie.jours.includes(String(j.jour))} aria-label={j.nom} />
              {j.court}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="ec-field">
        <span className="ec-label">
          Adresse de la cave <span className="muted">(facultatif)</span>
        </span>
        <input className="ec-input" name="adresse" autoComplete="street-address" maxLength={ADRESSE_MAX} defaultValue={saisie.adresse} />
        <span className="ec-help">Le lieu de rendez-vous de tes visiteurs. Sans changement, c&apos;est ta commune.</span>
      </label>
      <div key={reponse.n} className={`ec-field${erreurs.telephone ? " is-error" : ""}`}>
        <label className="ec-label" htmlFor="p-telephone">
          Téléphone de la cave <span className="muted">(facultatif)</span>
        </label>
        <input className="ec-input" id="p-telephone" name="telephone" type="tel" autoComplete="tel" defaultValue={saisie.telephone} aria-invalid={!!erreurs.telephone} aria-describedby="p-telephone-aide" />
        <span className="ec-help" id="p-telephone-aide" role={erreurs.telephone ? "alert" : undefined}>
          {erreurs.telephone ?? "Numéro public, pour un client en retard ou perdu."}
        </span>
      </div>
      <div className="pas-pied">
        <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
          Continuer
          <Icone icone={ArrowRight} />
        </button>
        <Lien className="ec-btn--lien pas-plus-tard" href={`/premiers-pas/${slug}/offre`}>
          Plus tard
        </Lien>
      </div>
      <AttenteEnvoi />
    </form>
  );
}
