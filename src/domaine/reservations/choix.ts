/**
 * Les listes fermées des réservations (E3). Règles métier tirées de la référence
 * (section E3) et de la maquette validée (`docs/maquettes/app/e-reservations.js`).
 * Pour en changer : la référence d'abord, puis ce fichier, puis la migration.
 */

/** E3 — Le numéro de la première réservation d'une cave (« N° 1001 »). Chaque cave compte pour elle. */
export const PREMIER_NUMERO_RESERVATION = 1001;

/** E3.3 — Les statuts d'une réservation. */
export const STATUTS_RESERVATION = ["demandee", "confirmee", "annulee_visiteur", "annulee_cave", "venue", "absente", "a_payer"] as const;
export type StatutReservation = (typeof STATUTS_RESERVATION)[number];

export const LIBELLES_STATUT: Record<StatutReservation, string> = {
  demandee: "Demandée",
  confirmee: "Confirmée",
  annulee_visiteur: "Annulée par le visiteur",
  annulee_cave: "Annulée par la cave",
  venue: "Visite faite",
  absente: "Absence",
  /** E8 — Paiement en ligne en cours : places tenues 15 minutes, confirmée seulement une fois payée. */
  a_payer: "Paiement en cours",
};

/** E3.4 — Le canal d'origine. Le site arrive avec E5. */
export const CANAUX = ["telephone", "sur_place", "email", "whatsapp", "site"] as const;
export type Canal = (typeof CANAUX)[number];

export const LIBELLES_CANAL: Record<Canal, string> = {
  telephone: "Téléphone",
  sur_place: "Sur place",
  email: "E-mail",
  whatsapp: "WhatsApp",
  site: "Site",
};

/** Les canaux qu'une cave choisit à la saisie manuelle (le site saisit lui-même). */
export const CANAUX_SAISIE: readonly Canal[] = ["telephone", "sur_place", "email", "whatsapp"];

/** E3.8 — Où en est une demande sur devis. */
export const ETATS_DEVIS = ["a_chiffrer", "envoye", "accepte"] as const;
export type EtatDevis = (typeof ETATS_DEVIS)[number];

/** Qui a agi (règle E3 : chaque changement est daté et attribué). */
export const ACTEURS = ["cave", "visiteur", "assistant"] as const;
export type Acteur = (typeof ACTEURS)[number];

/** Les messages au visiteur qu'une réservation prépare ; E4 les envoie (le rappel est préparé la veille). */
export const TYPES_MESSAGE = ["confirmation", "modification", "annulation", "devis", "rappel", "demande_recue", "remerciement", "remboursement", "fermeture"] as const;
export type TypeMessage = (typeof TYPES_MESSAGE)[number];

export const LIBELLES_MESSAGE: Record<TypeMessage, string> = {
  confirmation: "Confirmation",
  modification: "Réservation modifiée",
  annulation: "Annulation",
  devis: "Prix proposé",
  rappel: "Rappel de la veille",
  demande_recue: "Demande reçue",
  remerciement: "Merci, le lendemain",
  remboursement: "Remboursement",
  fermeture: "Fermeture de la cave",
};

/** « À faire » : un message que le visiteur n'a pas reçu. */
export const LIBELLES_NON_PARTI: Record<TypeMessage, string> = {
  confirmation: "Confirmation non partie",
  modification: "Message de modification non parti",
  annulation: "Message d'annulation non parti",
  devis: "Prix proposé non parti",
  rappel: "Rappel non parti",
  demande_recue: "Accusé de réception non parti",
  remerciement: "Merci non parti",
  remboursement: "Message de remboursement non parti",
  fermeture: "Message de fermeture non parti",
};

/** E3.7 — Motifs proposés (maquette). « À la demande du visiteur » rend l'annulation au visiteur. */
export const MOTIF_VISITEUR = "À la demande du visiteur";
/** D-068 — Une réservation qui n'aurait jamais dû exister : annulée sans message au visiteur, notée dans l'historique. */
export const MOTIF_ERREUR = "Doublon ou erreur de saisie";
export const MOTIFS_ANNULATION: readonly string[] = ["Météo", "Imprévu à la cave", MOTIF_VISITEUR, MOTIF_ERREUR];
/** « Cave fermée » s'appelait ainsi avant D-201 : des demandes refusées le portent encore. */
export const MOTIF_CAVE_FERMEE_ANCIEN = "Caveau fermé";
export const MOTIFS_REFUS: readonly string[] = ["Plus de place ce jour-là", "Cave fermée", "Demande hors de nos offres", MOTIF_ERREUR];
