import { ArrowRight } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import type { Cave } from "@/db/offres";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { ADRESSE_MAX, MESSAGES_PAS, TITRES_PAS } from "@/domaine/inscription/choix";
import { Logo } from "@/app/cave/[slug]/reglages/site/logo";
import { enregistrerPasCave } from "../actions";
import { Barre } from "./barre";
import { messageDe } from "@/lib/message";

const ERREURS: Record<string, string> = { langues: MESSAGES_PAS.langues, jours: MESSAGES_PAS.jours, adresse: MESSAGES_PAS.adresse };

/** Pas 1 : le logo, les langues parlées à l'accueil, les jours d'ouverture, l'adresse du caveau. */
export function PasCave({ cave, erreur }: { cave: Cave; erreur?: string }) {
  const message = messageDe(ERREURS, erreur);
  return (
    <>
      <Barre pas="cave" />
      <h1 className="title-page">{TITRES_PAS.cave.titre}</h1>
      <p className="sum">{TITRES_PAS.cave.phrase}</p>
      {message && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{message}</span>
        </div>
      )}
      <Logo slug={cave.slug} url={cave.logoUrl} />
      <form action={enregistrerPasCave.bind(null, cave.slug)} className="form pas-form">
        <fieldset className="ec-field pas-groupe">
          <legend className="ec-label">Langues parlées à l&apos;accueil</legend>
          <div className="jours">
            {LANGUES.map((l) => (
              <label key={l} className="ec-chip">
                <input type="checkbox" name="langues" value={l} defaultChecked={cave.langues.includes(l)} />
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
                <input type="checkbox" name="jours" value={j.jour} defaultChecked={cave.joursOuverture?.includes(j.jour) ?? false} aria-label={j.nom} />
                {j.court}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="ec-field">
          <span className="ec-label">
            Adresse du caveau <span className="muted">(facultatif)</span>
          </span>
          <input className="ec-input" name="adresse" autoComplete="street-address" maxLength={ADRESSE_MAX} defaultValue={cave.adresse} />
          <span className="ec-help">Le lieu de rendez-vous de tes visiteurs. Sans changement, c&apos;est ta commune.</span>
        </label>
        <div className="pas-pied">
          <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
            Continuer
            <Icone icone={ArrowRight} />
          </button>
          <Lien className="ec-btn--lien pas-plus-tard" href={`/premiers-pas/${cave.slug}/offre`}>
            Plus tard
          </Lien>
        </div>
        <AttenteEnvoi />
      </form>
    </>
  );
}
