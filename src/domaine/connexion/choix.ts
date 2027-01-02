/**
 * Les listes fermées de la connexion des caves (référence, section 9 : rôles).
 * Pour en changer : la référence d'abord, puis ce fichier, puis la migration.
 */

/** Section 9 — Le propriétaire règle tout ; le bureau gère offres, réservations et messages ; l'accueil voit le jour et coche les arrivées. */
export const ROLES = ["proprietaire", "bureau", "accueil"] as const;
export type Role = (typeof ROLES)[number];

export const LIBELLES_ROLE: Record<Role, string> = {
  proprietaire: "Propriétaire",
  bureau: "Bureau",
  accueil: "Accueil",
};

/** Le rôle proposé à l'ajout d'une personne : le moins large, la cave l'élargit si besoin. */
export const ROLE_PAR_DEFAUT: Role = "accueil";

export const DESCRIPTIONS_ROLE: Record<Role, string> = {
  proprietaire: "Règle tout, y compris l'équipe et le module du site.",
  bureau: "Gère les offres, les réservations et les messages.",
  accueil: "Voit l'agenda et les réservations, coche les arrivées.",
};

/** Les parties de l'application, et les rôles qui y entrent. */
export const ACCES = {
  agenda: ["proprietaire", "bureau", "accueil"],
  reservations: ["proprietaire", "bureau", "accueil"],
  /** Saisir, modifier, annuler, chiffrer, glisser une réservation ; bloquer un créneau. */
  gerer_reservations: ["proprietaire", "bureau"],
  /** E7.2 — Cocher l'arrivée ou l'absence. */
  arrivees: ["proprietaire", "bureau", "accueil"],
  offres: ["proprietaire", "bureau"],
  visiteurs: ["proprietaire", "bureau"],
  messages: ["proprietaire", "bureau"],
  module: ["proprietaire"],
  equipe: ["proprietaire"],
  /** E6.9 — La boîte des demandes : lire, répondre, classer. */
  demandes: ["proprietaire", "bureau"],
  /** E6.7, E6.8 — L'assistant du vigneron. Inscrire et bloquer demandent en plus `gerer_reservations`. */
  assistant: ["proprietaire", "bureau", "accueil"],
  /** Section 11 — Couper l'assistant, choisir ce qu'il fait seul. */
  reglages_assistant: ["proprietaire"],
  /** E8.4, E8.5 — Rembourser, lire le relevé et l'exporter. L'accueil ne touche pas à l'argent. */
  paiements: ["proprietaire", "bureau"],
  /** E8.6 — Relier le compte Stripe de la cave : là où arrive l'argent, le propriétaire seul. */
  reglages_paiement: ["proprietaire"],
  /** E2.6 — Relier, retirer un agenda Outlook ou Google, voir l'adresse du flux : le propriétaire et le bureau. */
  agendas: ["proprietaire", "bureau"],
  /** Section 12 — Télécharger toutes les réservations et tous les visiteurs : un fichier complet des clients, le propriétaire seul. */
  donnees: ["proprietaire"],
} as const satisfies Record<string, readonly Role[]>;
export type Partie = keyof typeof ACCES;

export function peutAcceder(role: Role, partie: Partie): boolean {
  return (ACCES[partie] as readonly Role[]).includes(role);
}

/** Le code reçu par e-mail : six chiffres, valable dix minutes, cinq essais. */
export const CODE_CHIFFRES = 6;
export const CODE_VALIDITE_MINUTES = 10;
export const CODE_ESSAIS_MAX = 5;
/** Pas plus de tant de codes demandés pour une adresse en une heure. */
export const CODES_PAR_HEURE_MAX = 5;
/** D-099 — Pas plus de tant de codes demandés depuis une même adresse IP en une heure (le code part vers n'importe quelle adresse). */
export const CODES_PAR_IP_HEURE_MAX = 20;
export const CODES_PAR_DOMAINE_HEURE_MAX = 20;
export const VERIFICATIONS_PAR_DOMAINE_HEURE_MAX = 30;
/** Le domaine réservé aux essais (RFC 2606) : il ne reçoit jamais d'e-mail. */
export const DOMAINE_DE_TEST = "example";

/** Le vigneron reste connecté sur son téléphone : la session dure 60 jours et se prolonge à l'usage. */
export const SESSION_JOURS = 60;
/** Une session utilisée se prolonge au plus une fois par jour (une écriture de plus, rarement). */
export const SESSION_PROLONGEE_APRES_HEURES = 24;

export const COOKIE_SESSION = "encave_session";
export const COOKIE_CONNEXION = "encave_connexion";

/** La marque d'une session finie pendant une saisie : le serveur la pose, l'écran la reconnaît et garde le texte. */
export const SESSION_FINIE = "ENCAVE_SESSION_FINIE";
