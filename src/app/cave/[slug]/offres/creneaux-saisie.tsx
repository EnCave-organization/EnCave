"use client";
/**
 * Refonte (D-088) — Les créneaux d'une nouvelle offre, saisis dans la même fiche (étape 4).
 * Rien n'est écrit avant « Enregistrer » ou « Publier » : le composant poste des champs simples
 * (`dispoMode`, `horaire` = « jour|heure », `dateCreneau` = « date|heure », `incompatibles`),
 * relus par le serveur avec les règles de la page Disponibilités.
 */
import { useState } from "react";
import type { Plages } from "./reprise";
import { Plus, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { FeuilleCalendrier } from "@/composants/selecteur-date";
import { FeuilleHeure } from "@/composants/selecteur-heure";
import { LIBELLES_MODE_DISPONIBILITE, MODES_DISPONIBILITE, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { libelleJour } from "@/domaine/calendrier/format";
import { JOURS_SEMAINE, MESSAGES_CALENDRIER } from "@/domaine/calendrier/regles";
import { creneauxParSemaine } from "@/domaine/calendrier/saisie-creneaux";

type Heure = { heure: string; jours: number[] };
type DatePrecise = { date: string; heure: string };

const TOUS = JOURS_SEMAINE.map((j) => j.jour);
const RACCOURCIS = [
  ["Tous les jours", TOUS],
  ["En semaine", TOUS.filter((j) => j <= 5)],
  ["Week-end", TOUS.filter((j) => j >= 6)],
] as const;

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;

export function CreneauxSaisie({
  mode,
  reprise,
  surMode,
  capacite,
  autres,
  joursOuverture = [],
  erreur,
  aujourdhui,
}: {
  reprise?: Plages;
  mode: ModeDisponibilite;
  surMode: (m: ModeDisponibilite) => void;
  capacite: string;
  autres: { id: string; titre: string }[];
  /** D-099 — Les jours où la cave reçoit (1 = lundi). Un raccourci les met d'un geste ; rien n'est coché d'avance (retour de Sam, D-106, D-171). */
  joursOuverture?: readonly number[];
  erreur?: string;
  /** Aujourd'hui en heure suisse (donné par le serveur), minimum du champ date. */
  aujourdhui: string;
}) {
  const [heures, setHeures] = useState<Heure[]>(reprise?.heures ?? []);
  const [dates, setDates] = useState<DatePrecise[]>(reprise?.dates ?? []);
  /** La feuille ouverte : une heure régulière, une date, ou l'heure de cette date. */
  const [choix, setChoix] = useState<"heure" | "date" | { date: string } | null>(null);
  /** Les jours choisis avant la première heure, d'un raccourci : ils vont aux heures ajoutées ensuite. */
  const [joursVoulus, setJoursVoulus] = useState<readonly number[]>([]);
  const [aide, setAide] = useState<string | null>(null);

  /** 3.2 — L'heure entre dans la liste sans jour coché d'avance, sauf ceux que la cave vient de choisir. */
  const ajouterHeure = (heure: string) => {
    if (heures.some((h) => h.heure === heure)) return setAide(`${heure} est déjà dans la liste.`);
    setHeures((xs) => [...xs, { heure, jours: [...joursVoulus] }].sort((a, b) => a.heure.localeCompare(b.heure)));
    setAide(null);
  };

  const trier = (xs: DatePrecise[]) => xs.sort((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`));
  /** La date se voit dès qu'elle est choisie, « heure à choisir », et la feuille de l'heure suit. */
  const ajouterDate = (date: string) => {
    setDates((xs) => (xs.some((d) => d.date === date && !d.heure) ? xs : trier([...xs, { date, heure: "" }])));
    setAide(null);
    setChoix({ date });
  };
  const poserHeure = (date: string, heure: string) => {
    const double = dates.some((d) => d.date === date && d.heure === heure);
    setDates((xs) => trier(double ? xs.filter((d) => d.date !== date || d.heure) : xs.map((d) => (d.date === date && !d.heure ? { date, heure } : d))));
    setAide(double ? MESSAGES_CALENDRIER.dejaCetteDate : null);
  };
  const prendreJours = (jours: readonly number[]) => {
    setJoursVoulus(jours);
    setHeures((xs) => xs.map((h) => ({ ...h, jours: [...jours] })));
  };

  const basculer = (heure: string, jour: number) =>
    setHeures((xs) =>
      xs.map((h) => (h.heure !== heure ? h : { ...h, jours: h.jours.includes(jour) ? h.jours.filter((j) => j !== jour) : [...h.jours, jour].sort() })),
    );

  // Les mêmes jours que « Tous les jours » ou « En semaine » : un bouton de plus ne dirait rien.
  const doublon = RACCOURCIS.some(([, jours]) => jours.join() === joursOuverture.join());
  const raccourcis = joursOuverture.length && !doublon ? [["Mes jours d'ouverture", joursOuverture] as const, ...RACCOURCIS] : RACCOURCIS;
  const horaires = heures.flatMap((h) => h.jours.map((jour) => ({ jour, heure: h.heure })));
  const parSemaine = creneauxParSemaine(horaires);
  const datesPretes = dates.filter((d) => d.heure).length;
  return (
    <div className="form creneaux-saisie" data-plages={JSON.stringify({ heures, dates })}>
      {erreur && (
        <p className="ec-erreur-champ" role="alert">
          {erreur}
        </p>
      )}
      <fieldset className="ec-field">
        <legend className="ec-label">Quand peut-on la réserver</legend>
        <div className="ec-seg">
          {MODES_DISPONIBILITE.map((m) => (
            <label key={m}>
              <input type="radio" name="dispoMode" value={m} checked={mode === m} onChange={() => surMode(m)} />
              {LIBELLES_MODE_DISPONIBILITE[m]}
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "reguliers" && (
        <>
          <div className="ec-field">
            <span className="ec-label" id="cr-jours">Les jours où tu reçois</span>
            <div className="cr-raccourcis" role="group" aria-labelledby="cr-jours">
              {raccourcis.map(([nom, jours]) => (
                <button key={nom} type="button" className="ec-chip" aria-pressed={heures.length ? heures.every((h) => h.jours.join() === jours.join()) : joursVoulus === jours} onClick={() => prendreJours(jours)}>
                  {nom}
                </button>
              ))}
            </div>
          </div>
          <ul className="cr-heures">
            {heures.map((h) => (
              <li key={h.heure} className="cr-heure" data-creneau-invalide={h.jours.length ? undefined : ""}>
                <b className="cr-h num">{h.heure}</b>
                <span className="cr-jours" role="group" aria-label={`Jours de ${h.heure}`}>
                  {JOURS_SEMAINE.map((j) => (
                    <button
                      key={j.jour}
                      type="button"
                      className="cr-jour"
                      aria-pressed={h.jours.includes(j.jour)}
                      aria-label={`${j.nom} ${h.heure}`}
                      onClick={() => basculer(h.heure, j.jour)}
                    >
                      {j.court}
                    </button>
                  ))}
                </span>
                <button type="button" className="ec-btn ec-btn--icon" aria-label={`Retirer ${h.heure}`} onClick={() => setHeures((xs) => xs.filter((x) => x.heure !== h.heure))}>
                  <Icone icone={Trash2} />
                </button>
                {!h.jours.length && (
                  <span className="ec-erreur-champ" role="alert">
                    Coche au moins un jour pour {h.heure}, ou retire cette heure.
                  </span>
                )}
                {h.jours.map((jour) => (
                  <input key={jour} type="hidden" name="horaire" value={`${jour}|${h.heure}`} />
                ))}
              </li>
            ))}
          </ul>
          <button type="button" className="ec-btn cr-ajout" aria-haspopup="dialog" onClick={() => setChoix("heure")}>
            <Icone icone={Plus} />
            Ajouter une heure
          </button>
          <p className="ec-well" aria-live="polite">
            {parSemaine
              ? `${pluriel(parSemaine, "créneau", "créneaux")} par semaine. Chaque créneau accueille jusqu'à ${capacite || "…"} personnes.`
              : heures.length ? "Choisis au moins un jour."
              : "Aucune heure pour l'instant. Ajoute la première, par exemple 10:00."}
          </p>
        </>
      )}

      {mode === "dates" && (
        <>
          <ul className="cr-dates">
            {dates.map((d) => (
              <li key={`${d.date}|${d.heure}`} className="line" data-creneau-invalide={d.heure ? undefined : ""}>
                <span className="t">
                  <b>
                    {libelleJour(d.date)}
                    {d.heure && `, ${d.heure}`}
                  </b>
                  {!d.heure && <span className="ec-erreur-champ" role="alert">Il manque l&apos;heure.</span>}
                </span>
                {!d.heure && (
                  <button type="button" className="ec-btn ec-btn--sm" aria-haspopup="dialog" onClick={() => setChoix({ date: d.date })}>
                    Choisir l&apos;heure
                  </button>
                )}
                <button
                  type="button"
                  className="ec-btn ec-btn--icon"
                  aria-label={`Retirer le ${libelleJour(d.date)}${d.heure && `, ${d.heure}`}`}
                  onClick={() => setDates((xs) => xs.filter((x) => x !== d))}
                >
                  <Icone icone={Trash2} />
                </button>
                {d.heure && <input type="hidden" name="dateCreneau" value={`${d.date}|${d.heure}`} />}
              </li>
            ))}
          </ul>
          <button type="button" className="ec-btn cr-ajout" aria-haspopup="dialog" onClick={() => setChoix("date")}>
            <Icone icone={Plus} />
            Ajouter une date
          </button>
          <p className="ec-well" aria-live="polite">
            {datesPretes ? `${pluriel(datesPretes, "date", "dates")}. Chaque date accueille jusqu'à ${capacite || "…"} personnes.` : dates.length ? "Choisis l'heure de ta date." : "Aucune date pour l'instant."}
          </p>
        </>
      )}

      {mode === "sur_demande" && (
        <p className="ec-well">Pas de créneau fixe : le visiteur propose une date et un nombre de personnes, tu chiffres chaque demande.</p>
      )}

      {choix === "heure" && <FeuilleHeure titre="Ajouter une heure" surChoix={ajouterHeure} surFermeture={() => setChoix((c) => (c === "heure" ? null : c))} />}
      {choix === "date" && (
        <FeuilleCalendrier titre="Ajouter une date" aujourdhui={aujourdhui} min={aujourdhui} surChoix={ajouterDate} surFermeture={() => setChoix((c) => (c === "date" ? null : c))} />
      )}
      {choix && typeof choix === "object" && (
        <FeuilleHeure titre={`${libelleJour(choix.date)} : à quelle heure`} surChoix={(h) => poserHeure(choix.date, h)} surFermeture={() => setChoix(null)} />
      )}

      {aide && (
        <p className="ec-erreur-champ" role="alert">
          {aide}
        </p>
      )}

      {autres.length > 0 && (
        <details className="cr-avance">
          <summary>Ne peut pas avoir lieu en même temps que…</summary>
          <div className="chips">
            {autres.map((o) => (
              <label key={o.id} className="ec-chip">
                <input type="checkbox" name="incompatibles" value={o.id} />
                {o.titre}
              </label>
            ))}
          </div>
          <p className="quiet">Un seul caveau, une seule personne pour accueillir : quand l&apos;une est réservée, l&apos;autre n&apos;est plus proposée à la même heure.</p>
        </details>
      )}
    </div>
  );
}
