"use client";
/**
 * Les deux dates d'une période (fermeture) : « au » commence au jour choisi dans « du » (retour 4.3 de Sam).
 * Le sélecteur de « au » s'ouvre donc sur le mois du début, et ne propose rien avant.
 */
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Icone } from "@/composants/icones";
import { bornesFermeture } from "@/domaine/calendrier/regles";

export function ChampsPeriode({ aujourdhui }: { aujourdhui: string }) {
  const [du, setDu] = useState("");
  const [auChoisi, setAuChoisi] = useState("");
  const { minAu, au } = bornesFermeture(du, auChoisi, aujourdhui);
  return (
    <div className="periode">
      <label className="ec-field">
        <span className="ec-label">Du</span>
        <input
          className="ec-input"
          type="date"
          name="du"
          min={aujourdhui}
          required
          value={du}
          onChange={(e) => setDu(e.target.value)}
        />
      </label>
      <span className="periode-fleche" aria-hidden="true">
        <Icone icone={ArrowRight} />
      </span>
      <label className="ec-field">
        <span className="ec-label">Au</span>
        <input
          className="ec-input"
          type="date"
          name="au"
          min={minAu}
          required
          value={au}
          onChange={(e) => setAuChoisi(e.target.value)}
        />
      </label>
    </div>
  );
}
