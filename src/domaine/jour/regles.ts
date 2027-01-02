/**
 * E7 — Jour J et suivi : la liste du jour, l'arrivée, la note après la visite, le merci du lendemain
 * et l'invitation à laisser un avis Google (référence, E7). Maquette : `docs/maquettes/app/e-jour.js`.
 */
import { dateLocale } from "@/domaine/calendrier/heure";
import type { StatutReservation } from "@/domaine/reservations/choix";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";

export const REGLES_SUIVI = {
  /** Règle E7 : une seule invitation à laisser un avis par visiteur et par année. */
  avisJoursEntre: 365,
  /** Une note après la visite reste courte : ce qu'ils ont aimé, ce qu'ils ont acheté. */
  noteMax: 1000,
  /** Les mots proposés sous la note (maquette). */
  mentionsNote: ["A acheté du vin", "Veut revenir", "À inviter aux événements"],
  /** Visiteurs sans réservation : bornes du nombre de personnes (maquette : 1 à 40). */
  sansReservationMin: 1,
  sansReservationMax: 40,
  /** Nom donné quand la cave n'en écrit pas (maquette). */
  nomSansReservation: "Visiteurs de passage",
  /** Le nom d'un visiteur de passage reste court. */
  nomMax: 120,
  /** « À faire » en haut de la page du jour : les plus proches d'abord, au plus tant de lignes. */
  aFaireMax: 20,
} as const;

/** Les refus de la page du jour, pour la cave. */
export const MESSAGES_JOUR = {
  noteLongue: `La note est trop longue : ${REGLES_SUIVI.noteMax} caractères au plus.`,
  noteAvant: "Une note s'ajoute après la visite, une fois l'arrivée ou l'absence cochée.",
  messageRegle: "Ce message n'attend plus rien : il est parti, ou il repart. Regarde la fiche.",
  personnes: `Indique entre ${REGLES_SUIVI.sansReservationMin} et ${REGLES_SUIVI.sansReservationMax} personnes.`,
  premierEnvoi: "Ton premier envoi était arrivé : {groupe}. Pour ajouter aussi ce qui est écrit ici, touche encore « Ajouter ».",
} as const;

/** Des visiteurs de passage au-delà des places : on le dit avec les chiffres, la cave décide. Vide : ils tiennent, ou le nombre n'est pas encore écrit. */
export function phraseDepassement({ prises, capacite }: { prises: number; capacite: number }, nombre: number): string {
  const trop = prises + nombre - capacite;
  if (!Number.isInteger(nombre) || nombre < REGLES_SUIVI.sansReservationMin || nombre > REGLES_SUIVI.sansReservationMax || trop <= 0) return "";
  return `Ça fera ${prises + nombre} personnes pour ${capacite} places. Tu peux quand même les ajouter : c'est toi qui accueilles.`;
}

const JOUR_MS = 86_400_000;

/** Règle E7 : pas de suivi aux absents ; le merci part le lendemain d'une visite marquée « venue ». */
export function merciDu(r: { statut: StatutReservation; date: string; email: string | null }, hier: string): boolean {
  return r.statut === "venue" && r.date === hier && !!r.email;
}

/** Une invitation à laisser un avis par visiteur et par année. */
export function avisPermis(dejaInviteLe: Date | null, maintenant: Date): boolean {
  return !dejaInviteLe || maintenant.getTime() - dejaInviteLe.getTime() >= REGLES_SUIVI.avisJoursEntre * JOUR_MS;
}

export const MESSAGE_LIEN_AVIS = "Ce lien d'avis n'est pas valable : colle l'adresse qui commence par https://.";

/** Le lien d'avis que la cave colle (Google Business Profile, « Demander des avis ») : une adresse https, rien d'autre. */
export function lienAvisValide(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  try {
    const u = new URL(t);
    return u.protocol === "https:" && t.length <= 500 ? u.toString() : null;
  } catch {
    return null;
  }
}

const REFUS_JOUR: Record<string, string> = { ...MESSAGES_RESERVATION, ...MESSAGES_JOUR };

/** Un refus revient dans l'adresse par sa clé, jamais en texte libre. */
export function cleRefusJour(message: string): string {
  return Object.entries(REFUS_JOUR).find(([, m]) => m === message)?.[0] ?? "autre";
}

/** Le message d'un refus, retrouvé par sa clé ; une clé inconnue donne un message général. */
export function messageRefusJour(cle: string | undefined): string | null {
  if (!cle) return null;
  return Object.hasOwn(REFUS_JOUR, cle) ? REFUS_JOUR[cle] : "Ce geste n'a pas pu être enregistré. Recharge la page et réessaie.";
}

/** Les deux dates civiles suisses sont comparées indépendamment du changement d’heure. */
export function retardEnJours(echeance: Date, maintenant: Date) {
  if (maintenant <= echeance) return "";
  const jours = (Date.parse(dateLocale(maintenant)) - Date.parse(dateLocale(echeance))) / 86_400_000;
  return jours ? `en retard de ${jours} jour${jours > 1 ? "s" : ""}` : "en retard depuis aujourd’hui";
}
