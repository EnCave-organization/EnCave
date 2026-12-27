"use client";
/**
 * Refonte (D-088) — Les créneaux d'une nouvelle offre, saisis dans la même fiche (étape 4).
 * Rien n'est écrit avant « Enregistrer » ou « Publier » : le composant poste des champs simples
 * (`dispoMode`, `horaire` = « jour|heure », `dateCreneau` = « date|heure », `incompatibles`),
 * relus par le serveur avec les règles de la page Disponibilités.
 */
import { useCallback, useEffect, useState } from "react";
import type { Plages } from "./reprise";
import { Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { SelecteurDate } from "@/composants/selecteur-date";
import { DELAI_AJOUT_AUTO_MS, LIBELLES_MODE_DISPONIBILITE, MODES_DISPONIBILITE, type ModeDisponibilite } from "@/domaine/calendrier/choix";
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

const HEURE_VALIDE = /^\d{2}:\d{2}$/;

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
  const [nouvelleHeure, setNouvelleHeure] = useState(reprise?.nouvelleHeure ?? "");
  const [nouvelleDate, setNouvelleDate] = useState(reprise?.nouvelleDate ?? { date: "", heure: "" });
  const [aide, setAide] = useState<string | null>(null);

  /** 3.2 — L'heure choisie entre dans la liste sans jour : la cave coche ensuite ceux où elle reçoit. */
  const ajouterHeure = useCallback(() => {
    if (!HEURE_VALIDE.test(nouvelleHeure)) return;
    setNouvelleHeure("");
    if (heures.some((h) => h.heure === nouvelleHeure)) return setAide(`${nouvelleHeure} est déjà dans la liste.`);
    setHeures((xs) => [...xs, { heure: nouvelleHeure, jours: [] }].sort((a, b) => a.heure.localeCompare(b.heure)));
    setAide(null);
  }, [heures, nouvelleHeure]);

  const ajouterDate = useCallback(() => {
    const { date, heure } = nouvelleDate;
    if (!date || !HEURE_VALIDE.test(heure)) return;
    setNouvelleDate({ date: "", heure: "" });
    if (dates.some((d) => d.date === date && d.heure === heure)) return setAide(MESSAGES_CALENDRIER.dejaCetteDate);
    setDates((xs) => [...xs, { date, heure }].sort((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`)));
    setAide(null);
  }, [dates, nouvelleDate]);

  // Une heure (ou une date et son heure) complète s'ajoute seule après un court silence ; quitter le champ ou Entrée l'ajoute tout de suite.
  useEffect(() => {
    if (!HEURE_VALIDE.test(nouvelleHeure)) return;
    const minuteur = setTimeout(ajouterHeure, DELAI_AJOUT_AUTO_MS);
    return () => clearTimeout(minuteur);
  }, [nouvelleHeure, ajouterHeure]);
  useEffect(() => {
    if (!nouvelleDate.date || !HEURE_VALIDE.test(nouvelleDate.heure)) return;
    const minuteur = setTimeout(ajouterDate, DELAI_AJOUT_AUTO_MS);
    return () => clearTimeout(minuteur);
  }, [nouvelleDate, ajouterDate]);

  const basculer = (heure: string, jour: number) =>
    setHeures((xs) =>
      xs.map((h) => (h.heure !== heure ? h : { ...h, jours: h.jours.includes(jour) ? h.jours.filter((j) => j !== jour) : [...h.jours, jour].sort() })),
    );

  // Les mêmes jours que « Tous les jours » ou « En semaine » : un bouton de plus ne dirait rien.
  const doublon = RACCOURCIS.some(([, jours]) => jours.join() === joursOuverture.join());
  const raccourcis = joursOuverture.length && !doublon ? [["Mes jours d'ouverture", joursOuverture] as const, ...RACCOURCIS] : RACCOURCIS;
  const horaires = heures.flatMap((h) => h.jours.map((jour) => ({ jour, heure: h.heure })));
  const parSemaine = creneauxParSemaine(horaires);
  return (
    <div className="form creneaux-saisie" data-plages={JSON.stringify({ heures, dates, nouvelleHeure, nouvelleDate })}>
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
              {raccourcis.map(([nom, jours]) => (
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
                    Coche au moins un jour pour {h.heure}, ou retire cette heure.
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
              onBlur={ajouterHeure}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  ajouterHeure();
                }
              }}
            />
            <span className="quiet">Choisis une heure : elle s&apos;ajoute toute seule.</span>
          </div>
          <p className="ec-well" aria-live="polite">
            {parSemaine
              ? `${pluriel(parSemaine, "créneau", "créneaux")} par semaine. Chaque créneau accueille jusqu'à ${capacite || "…"} personnes.`
              : heures.length ? "Choisis au moins un jour."
              : "Aucune heure pour l'instant : choisis la première, par exemple 10:00, puis coche les jours où tu reçois."}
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
            <SelecteurDate
              libelle="Date à ajouter"
              vide="Choisir la date"
              aujourdhui={aujourdhui}
              min={aujourdhui}
              valeur={nouvelleDate.date}
              surChangement={(date) => setNouvelleDate((x) => ({ ...x, date }))}
            />
            <input
              className="ec-input cr-champ-heure"
              type="time"
              aria-label="Heure de cette date"
              value={nouvelleDate.heure}
              onChange={(e) => setNouvelleDate((x) => ({ ...x, heure: e.target.value }))}
              onBlur={ajouterDate}
            />
            <span className="quiet">Choisis la date et l&apos;heure : elles s&apos;ajoutent toutes seules.</span>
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
