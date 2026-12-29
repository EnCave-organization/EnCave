/**
 * Les modes de disponibilité d'une offre (E2.1 à E2.3). Fichier sans dépendance :
 * le catalogue (E1) s'en sert pour une nouvelle offre.
 */
import type { TypeOffre } from "@/domaine/offres/choix";

/** E2.1 à E2.3 — Comment une offre se réserve. */
export const MODES_DISPONIBILITE = ["reguliers", "dates", "sur_demande"] as const;
export type ModeDisponibilite = (typeof MODES_DISPONIBILITE)[number];

export const LIBELLES_MODE_DISPONIBILITE: Record<ModeDisponibilite, string> = {
  reguliers: "Créneaux réguliers",
  dates: "Dates précises",
  sur_demande: "Sur demande",
};

/** E2.4 — Comment un visiteur a été prévenu d'une fermeture. */
export const MOYENS_PREVENIR = ["email", "telephone"] as const;
export type MoyenPrevenir = (typeof MOYENS_PREVENIR)[number];

/**
 * Le mode de départ d'une nouvelle offre selon son type (maquette, écran Disponibilités) :
 * un événement a des dates, un groupe sur mesure se chiffre à la demande, le reste a des créneaux réguliers.
 */
export function modeDisponibiliteParDefaut(type: TypeOffre): ModeDisponibilite {
  if (type === "evenement") return "dates";
  if (type === "groupe") return "sur_demande";
  return "reguliers";
}
