/**
 * E2.6 — Les listes fermées et les plafonds des agendas reliés (Outlook, Google).
 * Fichier sans dépendance : les écrans, la base et la lecture s'en servent.
 */

/** Un rendez-vous lu dans un agenda relié. Les heures sont des instants réels (UTC). */
export type EvenementExterne = {
  uid: string;
  debut: Date;
  /** Fin exclue. Égale au début pour un rendez-vous sans durée. */
  fin: Date;
  journeeEntiere: boolean;
  /** `null` pour un rendez-vous privé ou sans titre. */
  titre: string | null;
  /** L'agenda relié d'où il vient (rempli par la lecture de la base, pour l'écran). */
  agendaId?: string;
};

/** Combien de minutes sans nouvelle lecture avant de relire (« moins de 5 minutes », sans cron). */
export const PEREMPTION_MINUTES = 5;
/** Plus d'une heure sans lecture réussie : l'écran avertit la cave. */
export const ALERTE_RETARD_MINUTES = 60;
/** Une lecture à la fois par agenda : le verrou tient au plus ce temps. */
export const VERROU_SECONDES = 30;

export const AGENDAS_MAX = 5;
export const EVENEMENTS_MAX = 2000;
export const NOM_AGENDA_MAX = 80;
export const ADRESSE_MAX = 2048;
export const TAILLE_MAX_OCTETS = 2 * 1024 * 1024;
export const REDIRECTIONS_MAX = 3;
/** Garde-fou : une règle de répétition ne développe jamais plus d'occurrences que cela. */
export const ITERATIONS_MAX = 20_000;

/** Les délais d'attente de la lecture, selon qui attend. */
export const DELAI_PAGE_MS = 2_500;
export const DELAI_CREATION_MS = 4_000;
export const DELAI_ESSAI_MS = 6_000;
/** « Synchroniser maintenant » : la cave attend la réponse, comme pour la lecture d'essai. */
export const DELAI_SYNCHRO_MS = 6_000;
/** Dans le back-office, la relecture part après la réponse (`after`) : personne n'attend, on peut laisser un peu plus de temps. */
export const DELAI_ARRIERE_PLAN_MS = 4_000;

/** Ce qui peut mal tourner à la lecture. Une clé, jamais l'adresse. */
export const ERREURS_AGENDA = ["adresse", "introuvable", "refusee", "trop_lent", "trop_gros", "pas_un_agenda", "indisponible"] as const;
export type ErreurAgenda = (typeof ERREURS_AGENDA)[number];

/** Ce qui peut mal tourner quand on relie : la saisie, le doublon, la limite, ou une lecture qui échoue. */
export type ErreurRelier = ErreurAgenda | "nom" | "doublon" | "limite" | "publique";

export const MESSAGES_ERREUR_AGENDA: Record<ErreurRelier, string> = {
  nom: `Donne un nom à cet agenda (${NOM_AGENDA_MAX} caractères au plus), par exemple « Agenda de Claire ».`,
  doublon: "Cet agenda est déjà relié.",
  limite: `Tu as déjà relié ${AGENDAS_MAX} agendas, c'est le maximum.`,
  adresse: "Cette adresse ne marche pas : colle l'adresse secrète au format iCal (https).",
  publique:
    "C'est l'adresse publique de ton agenda Google, et ton agenda n'est pas public. Au même endroit, un peu plus bas, copie « Adresse secrète au format iCal ».",
  introuvable: "Cette adresse ne mène à rien. Elle a peut-être été régénérée.",
  refusee: "Cet agenda refuse la lecture. Vérifie que l'adresse secrète est la bonne.",
  trop_lent: "L'agenda a mis trop de temps à répondre.",
  trop_gros: "Cet agenda est trop volumineux pour être lu.",
  pas_un_agenda: "Cette adresse ne donne pas un agenda (format iCal).",
  indisponible: "L'agenda est momentanément injoignable.",
};

export const SOURCES_AGENDA = ["google", "outlook", "autre"] as const;
export type SourceAgenda = (typeof SOURCES_AGENDA)[number];
export const LIBELLES_SOURCE_AGENDA: Record<SourceAgenda, string> = { google: "Google", outlook: "Outlook", autre: "Autre agenda" };
/** Ce que dit une tuile occupée quand on ne peut pas nommer une seule source. */
export const NOM_AGENDA_PAR_DEFAUT = "ton agenda";
