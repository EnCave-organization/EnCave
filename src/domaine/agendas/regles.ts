/**
 * E2.6 — Règles des agendas reliés, sans base ni réseau : la fenêtre de lecture, la fraîcheur,
 * ce que chaque rôle voit d'un rendez-vous, la saisie d'un agenda.
 */
import { ajouterJours, dateLocale, instantDepuis } from "@/domaine/calendrier/heure";
import type { Role } from "@/domaine/connexion/choix";
import { normaliserAdresse } from "./adresse";
import { ALERTE_RETARD_MINUTES, NOM_AGENDA_MAX, PEREMPTION_MINUTES } from "./choix";

const MINUTE = 60_000;

/** De minuit la veille jusqu'à la fin du jour qui suit l'horizon de la cave (fin exclue), heure suisse. */
export function fenetreDeLecture(maintenant: Date, horizonJours: number): { du: Date; au: Date } {
  const aujourdhui = dateLocale(maintenant);
  return {
    du: instantDepuis(ajouterJours(aujourdhui, -1), "00:00")!,
    au: instantDepuis(ajouterJours(aujourdhui, horizonJours + 2), "00:00")!,
  };
}

/** Faut-il relire cet agenda ? Jamais tenté, ou tenté il y a 5 minutes ou plus. */
export function agendaPerime(derniereTentative: Date | null, maintenant: Date, peremptionMinutes = PEREMPTION_MINUTES): boolean {
  return !derniereTentative || maintenant.getTime() - derniereTentative.getTime() >= peremptionMinutes * MINUTE;
}

/** Plus d'une heure sans lecture réussie : l'écran avertit la cave. */
export function enRetard(derniereLectureOk: Date | null, maintenant: Date): boolean {
  return !derniereLectureOk || maintenant.getTime() - derniereLectureOk.getTime() > ALERTE_RETARD_MINUTES * MINUTE;
}

/** « il y a 2 min » */
export function libelleAge(le: Date | null, maintenant: Date): string {
  if (!le) return "pas encore lu";
  const minutes = Math.floor((maintenant.getTime() - le.getTime()) / MINUTE);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const heures = Math.floor(minutes / 60);
  if (heures < 24) return `il y a ${heures} h`;
  const jours = Math.floor(heures / 24);
  return `il y a ${jours} ${jours > 1 ? "jours" : "jour"}`;
}

/** Ce que ce rôle lit d'un rendez-vous externe : l'accueil, et tout rendez-vous privé, voient seulement « Occupé ». */
export function titreAffiche(titre: string | null, role: Role): string {
  return role === "accueil" || !titre?.trim() ? "Occupé" : titre.trim();
}

export type SaisieAgenda = { ok: true; nom: string; url: string } | { ok: false; erreur: "nom" | "adresse" };

/** Le nom (≤ 80 caractères) et l'adresse d'un agenda à relier. */
export function verifierSaisieAgenda(nom: string, adresse: string, local = false): SaisieAgenda {
  const n = nom.trim();
  if (!n || n.length > NOM_AGENDA_MAX) return { ok: false, erreur: "nom" };
  const a = normaliserAdresse(adresse, local);
  return a.ok ? { ok: true, nom: n, url: a.url } : { ok: false, erreur: "adresse" };
}
