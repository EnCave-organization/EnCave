/**
 * Les listes fermées des demandes (E6, référence section 7 et section 11).
 * Maquette validée : `docs/maquettes/app/e-demandes.js`.
 * Pour en changer : la référence d'abord, puis ce fichier, puis la migration.
 */
import { REGLAGES_TRADUCTION } from "@/domaine/offres/traduction";

/** Où en est une demande dans la boîte de réception (E6.9). */
export const ETATS_DEMANDE = ["brouillon", "a_la_main", "a_chiffrer", "envoyee", "inscrite", "repondue", "classee"] as const;
export type EtatDemande = (typeof ETATS_DEMANDE)[number];

export const LIBELLES_ETAT_DEMANDE: Record<EtatDemande, string> = {
  brouillon: "Réponse à relire",
  a_la_main: "À traiter à la main",
  a_chiffrer: "À chiffrer",
  envoyee: "En attente du visiteur",
  inscrite: "Réservation inscrite",
  repondue: "Répondu",
  classee: "Classée sans réponse",
};

/** Les états qui attendent encore quelque chose de la cave ou du visiteur (onglet « À traiter »). */
export const ETATS_OUVERTS: readonly EtatDemande[] = ["brouillon", "a_la_main", "a_chiffrer", "envoyee"];
/** Ceux qui attendent la cave (le compteur du menu). */
export const ETATS_A_TRAITER: readonly EtatDemande[] = ["brouillon", "a_la_main", "a_chiffrer"];

/** E6.1 — D'où vient la demande. Les mêmes valeurs que les canaux d'une réservation. */
export const CANAUX_DEMANDE = ["email", "whatsapp"] as const;
export type CanalDemande = (typeof CANAUX_DEMANDE)[number];

/**
 * E6.2 et section 11 — Ce que l'assistant reconnaît. Groupes, réclamations et presse sont toujours
 * « Toujours demander » : il ne propose pas de réponse.
 */
export const CATEGORIES = ["reservation", "groupe", "question", "reclamation", "presse", "autre", "hors_sujet"] as const;
export type Categorie = (typeof CATEGORIES)[number];

export const LIBELLES_CATEGORIE: Record<Categorie, string> = {
  reservation: "Demande de réservation",
  groupe: "Demande de groupe",
  question: "Question",
  reclamation: "Réclamation",
  presse: "Presse",
  autre: "Autre message",
  hors_sujet: "Sans rapport avec une réservation",
};

/** Section 11 — Pour ces catégories, l'assistant ne propose jamais de réponse : il transmet. */
export const TOUJOURS_DEMANDER: readonly Categorie[] = ["reclamation", "presse", "autre", "question"];

/** Réglages de l'assistant (D-042, D-059). Les variables d'environnement les remplacent sans changer le code. */
export const REGLAGES_ASSISTANT = {
  /** Le modèle de la traduction des offres : rapide et peu cher (D-059). */
  modele: REGLAGES_TRADUCTION.modele,
  /** Critère E6 : brouillon en moins de 2 minutes ; un appel ne doit jamais bloquer la cave plus longtemps. */
  delaiMs: 30_000,
  /** Un message plus long est coupé avant l'IA (aucune demande de réservation n'est aussi longue). */
  longueurMaxMessage: 6_000,
  /** Créneaux proposés au plus dans une réponse. */
  creneauxProposes: 3,
  /** Si le jour demandé est complet, on cherche des créneaux sur autant de jours après. */
  joursAlternatives: 14,
  /** La boîte de réception montre au plus tant de demandes par onglet. */
  listeMax: 200,
  /** Une réponse restée « en cours d'envoi » plus longtemps (envoi coupé) est reprise par la tâche du soir. */
  repriseApresMinutes: 15,
} as const;
