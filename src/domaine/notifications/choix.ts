/**
 * Les listes fermées des notifications (E4). Règles tirées de la référence (section E4)
 * et de la maquette validée (`docs/maquettes/app/e-messages.js`, `e-reglages.js`).
 * Pour en changer : la référence d'abord, puis ce fichier, puis la migration.
 */

/** Où en est l'envoi d'un message. */
export const ETATS_ENVOI = ["a_envoyer", "en_cours", "envoye", "simule", "bloque", "echec"] as const;
export type EtatEnvoi = (typeof ETATS_ENVOI)[number];

export const LIBELLES_ETAT_ENVOI: Record<EtatEnvoi, string> = {
  a_envoyer: "Prêt à partir",
  en_cours: "En cours d'envoi",
  envoye: "Envoyé",
  simule: "Mode essai : rien n'est parti",
  bloque: "Non envoyé",
  echec: "Échec de l'envoi",
};

/**
 * Le garde-fou des envois (D-064), réglé par la variable `EMAILS_MODE` :
 * - `essai` (par défaut) : chaque message est préparé et visible dans EnCave, aucun ne part ;
 * - `test` : chaque message part, mais seulement vers les adresses de `EMAILS_ADRESSES_TEST` ; un message pour un visiteur ou une cave part vers la première d'entre elles (D-082) ;
 * - `reel` : tout part. Seul Sam décide de ce passage.
 */
export const MODES_ENVOI = ["essai", "test", "reel"] as const;
export type ModeEnvoi = (typeof MODES_ENVOI)[number];
export const MODE_ENVOI_PAR_DEFAUT: ModeEnvoi = "essai";

export const LIBELLES_MODE_ENVOI: Record<ModeEnvoi, string> = {
  essai: "Mode essai : les messages sont préparés, aucun e-mail ne part.",
  test: "Mode test : chaque e-mail part vers l'adresse de test, jamais au visiteur ni à la cave.",
  reel: "Les e-mails partent aux visiteurs et à la cave.",
};

/** E4.4 et E4.5 — Ce que la cave reçoit. */
export const TYPES_ALERTE = ["nouvelle", "modification", "annulation", "demande", "resume"] as const;
export type TypeAlerte = (typeof TYPES_ALERTE)[number];

/** Ce qui part à la cave : ses alertes, et le bilan du mois (E4.8), réglé à part par `caves.bilan_du_mois`. */
export const TYPES_MESSAGE_CAVE = [...TYPES_ALERTE, "bilan"] as const;

export const LIBELLES_ALERTE: Record<TypeAlerte, string> = {
  nouvelle: "Nouvelle réservation",
  modification: "Modification",
  annulation: "Annulation",
  demande: "Demande à valider ou à chiffrer",
  resume: "Résumé de demain, chaque soir",
};

/** Règle E4 : pas de rappel pour une réservation prise moins de 24 heures avant. */
export const RAPPEL_DELAI_MIN_HEURES = 24;

/** Un message resté « en cours » plus longtemps (envoi interrompu) est repris par la tâche du soir. */
export const REPRISE_EN_COURS_MINUTES = 15;

/** Après autant d'échecs, le message reste en « échec » et la cave le voit. */
export const TENTATIVES_MAX = 3;

/** « C'est réglé » (À faire) : la cave a prévenu le visiteur elle-même, le message n'est plus jamais repris. */
export const ERREUR_PREVENU = "Prévenu par la cave.";

/** Une remarque du visiteur est coupée au-delà, dans l'alerte et le résumé : la fiche la montre en entier. */
export const REMARQUE_MAX = 200;

/** Délai maximal d'un appel au service d'envoi (règle perf : un délai nommé). */
export const DELAI_ENVOI_MS = 10_000;
