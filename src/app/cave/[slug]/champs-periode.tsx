"use client";
/**
 * Les deux dates d'une période (fermeture) : « au » commence au jour choisi dans « du » (retour 4.3 de Sam).
 * Les deux champs sont le calendrier maison du back-office (composants/selecteur-date.tsx) : « au » s'ouvre
 * donc sur le mois du début, et ne propose aucun jour avant.
 */
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Icone } from "@/composants/icones";
import { SelecteurDate } from "@/composants/selecteur-date";
import { bornesFermeture } from "@/domaine/calendrier/regles";

export function ChampsPeriode({ aujourdhui }: { aujourdhui: string }) {
  const [du, setDu] = useState("");
  const [auChoisi, setAuChoisi] = useState("");
  const { minAu, au } = bornesFermeture(du, auChoisi, aujourdhui);
  return (
    <div className="periode">
      <div className="ec-field">
        <span className="ec-label">Du</span>
        <SelecteurDate nom="du" libelle="Du" vide="Choisir" valeur={du} surChangement={setDu} aujourdhui={aujourdhui} min={aujourdhui} requis />
      </div>
      <span className="periode-fleche" aria-hidden="true">
        <Icone icone={ArrowRight} />
      </span>
      <div className="ec-field">
        <span className="ec-label">Au</span>
        <SelecteurDate nom="au" libelle="Au" vide="Choisir" valeur={au} surChangement={setAuChoisi} aujourdhui={aujourdhui} min={minAu} requis />
      </div>
    </div>
  );
}
