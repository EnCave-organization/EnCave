/**
 * Les modes de disponibilité d'une offre (E2.1 à E2.3). Fichier sans dépendance :
 * le catalogue (E1) s'en sert pour une nouvelle offre.
 */
import type { TypeOffre } from "@/domaine/offres/choix";

/**
 * 3.2 — Une heure choisie dans le champ s'ajoute seule après ce délai sans nouvelle frappe (millisecondes).
 * Assez long pour finir de taper « 10:30 » au clavier (le champ passe par « 10:03 »), assez court pour ne rien attendre.
 * Quitter le champ ou taper Entrée ajoute tout de suite.
 */
export const DELAI_AJOUT_AUTO_MS = 900;

/** E2.1 à E2.3 — Comment une offre se réserve. */
export const MODES_DISPONIBILITE = ["reguliers", "dates", "sur_demande"] as const;
export type ModeDisponibilite = (typeof MODES_DISPONIBILITE)[number];

export const LIBELLES_MODE_DISPONIBILITE: Record<ModeDisponibilite, string> = {
  reguliers: "Créneaux réguliers",
  dates: "Dates précises",
  sur_demande: "Sur demande",
};

/**
 * Le mode de départ d'une nouvelle offre selon son type (maquette, écran Disponibilités) :
 * un événement a des dates, un groupe sur mesure se chiffre à la demande, le reste a des créneaux réguliers.
 */
export function modeDisponibiliteParDefaut(type: TypeOffre): ModeDisponibilite {
  if (type === "evenement") return "dates";
  if (type === "groupe") return "sur_demande";
  return "reguliers";
}
