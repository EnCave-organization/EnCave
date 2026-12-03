/**
 * Les réglages de départ d'une nouvelle cave, avant qu'elle les change dans EnCave.
 * Chaque valeur suit une règle de la référence ; la cave peut toutes les modifier.
 */
import type { Langue } from "@/domaine/offres/choix";

export const REGLAGES_DEPART_CAVE = {
  /** Principe 4 : français, allemand, anglais. */
  langues: ["fr", "de", "en"] as Langue[],
  /** E1 : l'offre la plus courante d'une cave valaisanne. */
  offreTypeDefaut: "degustation" as const,
  offreModePrixDefaut: "par_personne" as const,
  offreDureeMinutesDefaut: 60,
  offrePersonnesMinDefaut: 2,
  offrePersonnesMaxDefaut: 12,
  offreConfirmationDefaut: "immediate" as const,
  offreDelaiMinHeuresDefaut: 2,
  offreAnnulationHeuresDefaut: 24,
  /** E1.3 : tarif enfant jusqu'à 15 ans révolus. */
  ageMaxEnfant: 15,
  /** E2 : créneaux proposés six mois à l'avance. */
  horizonJours: 180,
  /** E3 : une demande tient ses places 48 heures. */
  demandeDelaiHeures: 48,
};
