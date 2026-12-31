"use client";
/** Pas 3 : choisir les jours, ajouter ou retirer des heures ; le résumé se met à jour sous les yeux. */
import { useState } from "react";
import { ArrowRight, Plus, X } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { FeuilleHeure } from "@/composants/selecteur-heure";
import { resumeCreneaux } from "@/domaine/inscription/resume-creneaux";
import { enregistrerHoraires } from "../actions";

type JourSemaine = { jour: number; nom: string; court: string };

export function FormulaireHoraires({ slug, offreId, joursSemaine, jours: joursDepart, heures: heuresDepart, dureeMinutes, places }: { slug: string; offreId: string; joursSemaine: readonly JourSemaine[]; jours: number[]; heures: string[]; dureeMinutes: number; places: number }) {
  const [jours, setJours] = useState<number[]>(joursDepart);
  const [heures, setHeures] = useState<string[]>(heuresDepart);
  const [ajout, setAjout] = useState(false);
  const basculer = (j: number) => setJours((l) => (l.includes(j) ? l.filter((x) => x !== j) : [...l, j].sort()));
  const ajouter = (h: string) => setHeures((l) => (l.includes(h) ? l : [...l, h].sort()));
  return (
    <FormulaireGarde dedans action={enregistrerHoraires.bind(null, slug, offreId)} className="form pas-form">
      <fieldset className="ec-field pas-groupe">
        <legend className="ec-label">Les jours</legend>
        <div className="jours">
          {joursSemaine.map((j) => (
            <label key={j.jour} className="ec-chip">
              <input type="checkbox" name="jour" value={j.jour} checked={jours.includes(j.jour)} onChange={() => basculer(j.jour)} aria-label={j.nom} />
              {j.court}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="ec-field pas-groupe">
        <span className="ec-label" id="p-heures">
          Les heures de début
        </span>
        <ul className="chips" aria-labelledby="p-heures">
          {heures.map((h) => (
            <li key={h} className="ec-chip pas-heure">
              {h}
              <input type="hidden" name="heure" value={h} />
              <button type="button" aria-label={`Retirer ${h}`} onClick={() => setHeures((l) => l.filter((x) => x !== h))}>
                <Icone icone={X} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="ec-btn cr-ajout" aria-haspopup="dialog" onClick={() => setAjout(true)}>
          <Icone icone={Plus} />
          Ajouter une heure
        </button>
        {ajout && <FeuilleHeure titre="Ajouter une heure" surChoix={ajouter} surFermeture={() => setAjout(false)} />}
      </div>
      <p className="pas-resume" role="status" aria-live="polite">
        {resumeCreneaux({ jours, heures, dureeMinutes, places })}
      </p>
      <div className="pas-pied">
        <button type="submit" className="ec-btn ec-btn--primary ec-btn--block" disabled={!jours.length || !heures.length}>
          Continuer
          <Icone icone={ArrowRight} />
        </button>
      </div>
      <AttenteEnvoi />
    </FormulaireGarde>
  );
}
