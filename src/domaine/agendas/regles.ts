/**
 * E2.6 — Règles des agendas reliés, sans base ni réseau : la fenêtre de lecture, la fraîcheur,
 * ce que chaque rôle voit d'un rendez-vous, la saisie d'un agenda.
 */
import { ajouterJours, dateLocale, heureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import type { Role } from "@/domaine/connexion/choix";
import { normaliserAdresse } from "./adresse";
import { ALERTE_RETARD_MINUTES, LIBELLES_SOURCE_AGENDA, NOM_AGENDA_MAX, NOM_AGENDA_PAR_DEFAUT, PEREMPTION_MINUTES, type EvenementExterne, type SourceAgenda } from "./choix";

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

/** « Outlook », « Google », ou « ton agenda » quand plusieurs sources (ou une source inconnue) occupent le créneau. */
export function nomSource(sources: SourceAgenda[]): string {
  const uniques = [...new Set(sources)];
  return uniques.length === 1 && uniques[0] !== "autre" ? LIBELLES_SOURCE_AGENDA[uniques[0]] : NOM_AGENDA_PAR_DEFAUT;
}

/** La lecture réussie la plus ancienne des agendas reliés ; `null` si l'un n'a jamais été lu, ou s'il n'y en a aucun. */
export function lectureLaPlusAncienne(agendas: { derniereLectureOk: Date | null }[]): Date | null {
  if (!agendas.length || agendas.some((a) => !a.derniereLectureOk)) return null;
  return new Date(Math.min(...agendas.map((a) => a.derniereLectureOk!.getTime())));
}

/** Ce que l'Agenda écrit pour l'heure d'un rendez-vous externe un jour donné : « 10:00–11:30 », « 10:00 » ou « Journée ». */
export function plageExterne(e: EvenementExterne, date: string): string {
  if (e.journeeEntiere) return "Journée";
  const debut = dateLocale(e.debut) < date ? "00:00" : heureLocale(e.debut);
  if (e.fin.getTime() <= e.debut.getTime()) return debut;
  const fin = dateLocale(new Date(e.fin.getTime() - 1)) > date ? "24:00" : heureLocale(e.fin);
  return `${debut}–${fin}`;
}

/** Ce que « Synchroniser maintenant » a fait, pour le dire à la cave (voir `synchroniserAgendas`). */
export type BilanSynchronisation = { agendas: number; lus: number; enErreur: number; dejaEnCours: number; evenements: number };

/** Le message affiché après « Synchroniser maintenant ». */
export function messageSynchro(b: BilanSynchronisation): string {
  if (b.agendas === 0) return "Aucun agenda relié à relire.";
  const reste = "les derniers rendez-vous connus restent pris en compte";
  if (b.lus === 0 && b.enErreur === 0) return "Une lecture est déjà en cours. Réessaie dans quelques secondes.";
  if (b.lus === 0) return `${b.agendas > 1 ? "Aucun agenda n'a pu être lu" : "L'agenda n'a pas pu être lu"} : ${reste}.`;
  if (b.enErreur > 0) return `${b.lus} agenda${b.lus > 1 ? "s" : ""} sur ${b.agendas} relu${b.lus > 1 ? "s" : ""}. ${b.enErreur} n'a pas pu être lu : ${reste}.`;
  const quand = b.lus > 1 ? `${b.lus} agendas relus` : "Agenda relu";
  return `${quand} à l'instant : ${b.evenements === 0 ? "aucun rendez-vous" : `${b.evenements} rendez-vous`}.`;
}

/** Le bilan voyage dans l'adresse de retour (`?fait=sync_1_1_0_0_12`) : cinq nombres, jamais de texte libre. */
export function cleBilan(b: BilanSynchronisation): string {
  return `sync_${b.agendas}_${b.lus}_${b.enErreur}_${b.dejaEnCours}_${b.evenements}`;
}

export function bilanDepuisCle(cle: unknown): BilanSynchronisation | null {
  const m = typeof cle === "string" ? /^sync_(\d{1,4})_(\d{1,4})_(\d{1,4})_(\d{1,4})_(\d{1,6})$/.exec(cle) : null;
  if (!m) return null;
  const [agendas, lus, enErreur, dejaEnCours, evenements] = m.slice(1).map(Number);
  return { agendas, lus, enErreur, dejaEnCours, evenements };
}
