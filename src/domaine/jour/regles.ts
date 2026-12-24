/**
 * E7 — Jour J et suivi : la liste du jour, l'arrivée, la note après la visite, le merci du lendemain
 * et l'invitation à laisser un avis Google (référence, E7). Maquette : `docs/maquettes/app/e-jour.js`.
 */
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
  personnes: `Indique entre ${REGLES_SUIVI.sansReservationMin} et ${REGLES_SUIVI.sansReservationMax} personnes.`,
} as const;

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

/** Chaque journée de retard commencée compte, même la première. */
export function retardEnJours(ms: number) {
  const jours = Math.ceil(ms / 86_400_000);
  return jours > 0 ? `en retard de ${jours} jour${jours > 1 ? "s" : ""}` : "";
}
