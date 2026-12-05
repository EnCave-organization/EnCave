"use client";
/**
 * 3.2 — La durée d'une offre, en minutes : un nombre libre (75 min, 100 min…) avec des raccourcis courants.
 * Vide : durée variable. Les bornes et les raccourcis viennent de `choix.ts`.
 */
import { useId, useState } from "react";
import { DUREES_PROPOSEES, DUREE_OFFRE } from "@/domaine/offres/choix";
import { libelleDuree } from "@/domaine/offres/format";

export function ChampDuree({ defaut, erreur }: { defaut: number | null; erreur?: string }) {
  const [valeur, setValeur] = useState(defaut === null ? "" : String(defaut));
  const id = useId();
  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <label className="ec-label" htmlFor={id}>
        Durée (en minutes)
      </label>
      <input
        className="ec-input"
        id={id}
        name="duree"
        type="number"
        inputMode="numeric"
        min={DUREE_OFFRE.min}
        max={DUREE_OFFRE.max}
        step={1}
        placeholder="Variable"
        value={valeur}
        onChange={(ev) => setValeur(ev.target.value)}
      />
      <span className="chips" role="group" aria-label="Durées courantes">
        {DUREES_PROPOSEES.map((minutes) => (
          <button key={minutes} type="button" className="ec-chip" aria-pressed={valeur === String(minutes)} onClick={() => setValeur(String(minutes))}>
            {libelleDuree(minutes)}
          </button>
        ))}
        <button type="button" className="ec-chip" aria-pressed={valeur === ""} onClick={() => setValeur("")}>
          Variable
        </button>
      </span>
      {erreur ? <span className="ec-help">{erreur}</span> : <span className="ec-help">Vide : la durée varie d&apos;une visite à l&apos;autre.</span>}
    </div>
  );
}
