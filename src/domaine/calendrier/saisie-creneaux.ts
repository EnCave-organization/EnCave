/**
 * Refonte du back-office (D-088) : les créneaux se saisissent avec la nouvelle offre (étape 4),
 * et s'enregistrent dans la même transaction. Le formulaire poste des valeurs simples :
 * `horaire` = « jour|heure » (1 = lundi), `dateCreneau` = « date|heure », `incompatibles` = identifiants.
 * Les règles sont celles de la page Disponibilités (verifierHoraire, verifierDateOffre).
 */
import { z } from "zod";
import { MODES_DISPONIBILITE, type ModeDisponibilite } from "./choix";
import { MESSAGES_CALENDRIER, verifierDateOffre, verifierHoraire } from "./regles";

export type CreneauxSaisis = {
  mode: ModeDisponibilite;
  horaires: { jour: number; heure: string }[];
  dates: { date: string; heure: string }[];
  incompatibles: string[];
};

export type CreneauxBruts = { mode: string; horaires: string[]; dates: string[]; incompatibles: string[] };

export const MESSAGE_SANS_CRENEAU = "Ajoute au moins un créneau pour que l'offre se réserve, ou choisis « Sur demande ».";

const unique = <T>(xs: T[], cle: (x: T) => string) => [...new Map(xs.map((x) => [cle(x), x])).values()];

export function lireCreneauxSaisis(brut: CreneauxBruts, maintenant: Date): { ok: true; creneaux: CreneauxSaisis } | { ok: false; erreur: string } {
  const mode = brut.mode as ModeDisponibilite;
  if (!MODES_DISPONIBILITE.includes(mode)) return { ok: false, erreur: MESSAGES_CALENDRIER.mode };

  const horaires =
    mode === "reguliers"
      ? unique(
          brut.horaires.map((v) => {
            const [jour, heure = ""] = v.split("|");
            return { jour: Number(jour), heure };
          }),
          (h) => `${h.jour}|${h.heure}`,
        )
      : [];
  for (const h of horaires) {
    const refus = verifierHoraire(h.jour, h.heure);
    if (refus) return { ok: false, erreur: refus };
  }

  const dates =
    mode === "dates"
      ? unique(
          brut.dates.map((v) => {
            const [date, heure = ""] = v.split("|");
            return { date, heure };
          }),
          (d) => `${d.date}|${d.heure}`,
        )
      : [];
  for (const d of dates) {
    const refus = verifierDateOffre(d.date, d.heure, maintenant);
    if (refus) return { ok: false, erreur: refus };
  }

  const incompatibles = [...new Set(brut.incompatibles)];
  if (!incompatibles.every((id) => z.uuid().safeParse(id).success)) return { ok: false, erreur: "Une offre choisie n'existe plus." };

  return { ok: true, creneaux: { mode, horaires, dates, incompatibles } };
}

/** L'offre a de quoi se réserver : « Sur demande », ou au moins une heure, ou au moins une date. */
export function aDesCreneaux(c: CreneauxSaisis): boolean {
  if (c.mode === "sur_demande") return true;
  return c.mode === "reguliers" ? c.horaires.length > 0 : c.dates.length > 0;
}

export function creneauxParSemaine(horaires: { jour: number; heure: string }[]): number {
  return new Set(horaires.map((h) => `${h.jour}|${h.heure}`)).size;
}
