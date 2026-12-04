"use client";
/**
 * Refonte (D-088) — Les créneaux d'une nouvelle offre, saisis dans la même fiche (étape 4).
 * Rien n'est écrit avant « Enregistrer » ou « Publier » : le composant poste des champs simples
 * (`dispoMode`, `horaire` = « jour|heure », `dateCreneau` = « date|heure », `incompatibles`),
 * relus par le serveur avec les règles de la page Disponibilités.
 */
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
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
  surMode,
  capacite,
  autres,
  erreur,
  aujourdhui,
}: {
  mode: ModeDisponibilite;
  surMode: (m: ModeDisponibilite) => void;
  capacite: string;
  autres: { id: string; titre: string }[];
  erreur?: string;
  /** Aujourd'hui en heure suisse (donné par le serveur), minimum du champ date. */
  aujourdhui: string;
}) {
  const [heures, setHeures] = useState<Heure[]>([]);
  const [dates, setDates] = useState<DatePrecise[]>([]);
  const [nouvelleHeure, setNouvelleHeure] = useState("");
  const [nouvelleDate, setNouvelleDate] = useState({ date: "", heure: "" });
  const [aide, setAide] = useState<string | null>(null);

  function ajouterHeure() {
    if (!/^\d{2}:\d{2}$/.test(nouvelleHeure)) return setAide(MESSAGES_CALENDRIER.heure);
    if (heures.some((h) => h.heure === nouvelleHeure)) return setAide(`${nouvelleHeure} est déjà dans la liste.`);
    // La nouvelle heure reprend les jours de la précédente, tous les jours pour la première.
    const jours = heures.at(-1)?.jours ?? TOUS;
    setHeures((xs) => [...xs, { heure: nouvelleHeure, jours: [...jours] }].sort((a, b) => a.heure.localeCompare(b.heure)));
    setNouvelleHeure("");
    setAide(null);
  }

  function ajouterDate() {
    const { date, heure } = nouvelleDate;
    if (!date) return setAide(MESSAGES_CALENDRIER.date);
    if (!/^\d{2}:\d{2}$/.test(heure)) return setAide(MESSAGES_CALENDRIER.heure);
    if (dates.some((d) => d.date === date && d.heure === heure)) return setAide(MESSAGES_CALENDRIER.dejaCetteDate);
    setDates((xs) => [...xs, { date, heure }].sort((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`)));
    setNouvelleDate({ date: "", heure: "" });
    setAide(null);
  }

  const basculer = (heure: string, jour: number) =>
    setHeures((xs) =>
      xs.map((h) => (h.heure !== heure ? h : { ...h, jours: h.jours.includes(jour) ? h.jours.filter((j) => j !== jour) : [...h.jours, jour].sort() })),
    );

  const horaires = heures.flatMap((h) => h.jours.map((jour) => ({ jour, heure: h.heure })));
  const parSemaine = creneauxParSemaine(horaires);

  return (
    <div className="form creneaux-saisie">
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
          {heures.length > 0 && (
            <div className="cr-raccourcis" role="group" aria-label="Appliquer à toutes les heures">
              {RACCOURCIS.map(([nom, jours]) => (
                <button key={nom} type="button" className="ec-btn ec-btn--sm" onClick={() => setHeures((xs) => xs.map((h) => ({ ...h, jours: [...jours] })))}>
                  {nom}
                </button>
              ))}
            </div>
          )}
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
                    Coche au moins un jour, ou retire cette heure.
                  </span>
                )}
                {h.jours.map((jour) => (
                  <input key={jour} type="hidden" name="horaire" value={`${jour}|${h.heure}`} />
                ))}
              </li>
            ))}
          </ul>
          <div className="optadd">
            <input
              className="ec-input cr-champ-heure"
              type="time"
              aria-label="Heure à ajouter"
              value={nouvelleHeure}
              onChange={(e) => setNouvelleHeure(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  ajouterHeure();
                }
              }}
            />
            <button type="button" className="ec-btn" onClick={ajouterHeure}>
              <Icone icone={Plus} />
              Ajouter l&apos;heure
            </button>
          </div>
          <p className="ec-well" aria-live="polite">
            {parSemaine
              ? `${pluriel(parSemaine, "créneau", "créneaux")} par semaine. Chaque créneau accueille jusqu'à ${capacite || "…"} personnes.`
              : "Aucune heure pour l'instant : ajoute la première, par exemple 10:00. Elle vaut pour tous les jours, décoche ceux où tu ne reçois pas."}
          </p>
        </>
      )}

      {mode === "dates" && (
        <>
          <ul className="cr-dates">
            {dates.map((d) => (
              <li key={`${d.date}|${d.heure}`} className="line">
                <span className="t">
                  <b>
                    {libelleJour(d.date)}, {d.heure}
                  </b>
                </span>
                <button
                  type="button"
                  className="ec-btn ec-btn--icon"
                  aria-label={`Retirer le ${libelleJour(d.date)}, ${d.heure}`}
                  onClick={() => setDates((xs) => xs.filter((x) => x !== d))}
                >
                  <Icone icone={Trash2} />
                </button>
                <input type="hidden" name="dateCreneau" value={`${d.date}|${d.heure}`} />
              </li>
            ))}
          </ul>
          <div className="optadd">
            <input
              className="ec-input"
              type="date"
              aria-label="Date à ajouter"
              min={aujourdhui}
              value={nouvelleDate.date}
              onChange={(e) => setNouvelleDate((x) => ({ ...x, date: e.target.value }))}
            />
            <input
              className="ec-input cr-champ-heure"
              type="time"
              aria-label="Heure de cette date"
              value={nouvelleDate.heure}
              onChange={(e) => setNouvelleDate((x) => ({ ...x, heure: e.target.value }))}
            />
            <button type="button" className="ec-btn" onClick={ajouterDate}>
              <Icone icone={Plus} />
              Ajouter la date
            </button>
          </div>
          <p className="ec-well" aria-live="polite">
            {dates.length ? `${pluriel(dates.length, "date", "dates")}. Chaque date accueille jusqu'à ${capacite || "…"} personnes.` : "Aucune date pour l'instant."}
          </p>
        </>
      )}

      {mode === "sur_demande" && (
        <p className="ec-well">Pas de créneau fixe : le visiteur propose une date et un nombre de personnes, tu chiffres chaque demande.</p>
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
