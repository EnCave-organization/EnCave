/**
 * E8 — Les listes fermées du paiement (référence, section E8 ; maquette : e-jour.js `payInfo`, paiements).
 * Pour en changer : la référence d'abord, puis ce fichier, puis la migration.
 */

/** E8.1 — Par offre : sans paiement, sur place, acompte, ou paiement complet en ligne. */
export const MODES_PAIEMENT = ["aucun", "sur_place", "acompte", "complet"] as const;
export type ModePaiement = (typeof MODES_PAIEMENT)[number];
export const estEnLigne = (m: ModePaiement) => m === "acompte" || m === "complet";

export const LIBELLES_MODE_PAIEMENT: Record<ModePaiement, string> = {
  aucun: "Sans paiement",
  sur_place: "Paiement sur place",
  acompte: "Acompte en ligne",
  complet: "Paiement complet en ligne",
};

export const AIDES_MODE_PAIEMENT: Record<ModePaiement, string> = {
  aucun: "Rien à encaisser : offert, ou réglé autrement.",
  sur_place: "Le visiteur paie à la cave. Conseillé pour une dégustation ou une visite.",
  acompte: "Une part à la réservation, le reste sur place. Conseillé pour les groupes et les forfaits.",
  complet: "Tout à la réservation. Conseillé pour les événements à places limitées.",
};

/** E8.2 — Twint et cartes. */
export const MOYENS_PAIEMENT = ["twint", "carte"] as const;
export type MoyenPaiement = (typeof MOYENS_PAIEMENT)[number];
export const LIBELLES_MOYEN: Record<MoyenPaiement, string> = { twint: "TWINT", carte: "Carte" };

/** Un mouvement : un encaissement ou un remboursement. */
export const SENS_PAIEMENT = ["encaissement", "remboursement"] as const;
export type SensPaiement = (typeof SENS_PAIEMENT)[number];

export const ETATS_PAIEMENT = ["en_attente", "reussi", "echoue", "annule"] as const;
export type EtatPaiement = (typeof ETATS_PAIEMENT)[number];

/** Le prestataire : « simulation » en mode essai (D-079), Stripe une fois le compte de la cave ouvert. */
export const FOURNISSEURS_PAIEMENT = ["simulation", "stripe"] as const;
export type FournisseurPaiement = (typeof FOURNISSEURS_PAIEMENT)[number];
