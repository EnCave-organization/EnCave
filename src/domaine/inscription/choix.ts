/**
 * Les valeurs de l'inscription des caves en libre-service (D-099).
 * Pour en changer une : ici, rien d'autre. Aucune valeur n'est codée ailleurs.
 */
import type { Langue } from "@/domaine/offres/choix";

/** D'où vient une cave : ouverte à la main par Claude, ou inscrite seule par son propriétaire. */
export const ORIGINES_CAVE = ["manuelle", "inscription"] as const;
export type OrigineCave = (typeof ORIGINES_CAVE)[number];

/** Anti-abus : combien de caves une même adresse peut posséder. */
export const CAVES_PAR_ADRESSE_MAX = 3;
/** Anti-abus : combien de caves s'ouvrent depuis une même adresse IP en un jour. */
export const CAVES_PAR_IP_JOUR_MAX = 10;
/** Un jour, en heures, pour la limite par IP. */
export const FENETRE_CAVES_IP_HEURES = 24;

/** La recherche dans le registre : au moins 2 caractères, au plus 60, huit fiches par page (« Voir plus » donne la page suivante). */
export const RECHERCHE_MIN = 2;
export const RECHERCHE_MAX = 60;
export const RESULTATS_RECHERCHE_MAX = 8;

/** Le slug : combien de candidats on essaie dans l'ordre, et combien de fois on réessaie si deux ouvertures se croisent. */
export const CANDIDATS_SLUG_MAX = 8;
export const ESSAIS_SLUG_MAX = 3;
export const SLUG_LONGUEUR_MAX = 40;

/** Les mots qu'on retire au début d'un nom de cave pour en faire une adresse (« Cave des Trois Murets » donne trois-murets). */
export const MOTS_DE_NOM_A_RETIRER = ["cave", "domaine", "maison", "le", "la", "les", "l", "de", "du", "des", "d"] as const;
/** Le slug de repli quand le nom ne donne rien (« ??? »). */
export const SLUG_DE_REPLI = "cave";

/** La langue d'une cave saisie à la main : celle de l'écran d'inscription. */
export const LANGUE_DE_SAISIE: Langue = "fr";

/** Longueurs maximales des champs de « Ouvrir ma cave ». */
export const LONGUEURS = { nom: 80, commune: 60, site: 200, prenom: 40, nomFamille: 60 } as const;

export const MESSAGES_OUVERTURE = {
  nom: "Écris le nom de ta cave.",
  commune: "Écris ta commune.",
  prenom: "Écris ton prénom.",
  nomFamille: "Écris ton nom.",
  conditions: "Coche la case pour ouvrir ta cave.",
  site: "Ce site n'a pas l'air d'une adresse web (www.ta-cave.ch).",
  trop_long: "C'est trop long : raccourcis ce champ.",
} as const;

/** Les refus de l'ouverture qui ne viennent pas d'un champ. */
export const MESSAGES_REFUS_OUVERTURE = {
  trop_de_caves_adresse: "Cette adresse e-mail a déjà ouvert plusieurs caves. Écris-nous si tu en as besoin d'autres.",
  trop_de_caves_ip: "Trop de caves ouvertes depuis ce réseau aujourd'hui. Réessaie demain.",
  fiche_prise: "Cette cave est déjà sur EnCave : demande au propriétaire de t'ajouter (Réglages, Équipe).",
  deja_ouverte: "Tu as déjà ouvert une cave avec ce nom.",
} as const;
export type RefusOuverture = keyof typeof MESSAGES_REFUS_OUVERTURE;

/** Au-dessus d'une fiche déjà ouverte dans la recherche du registre. */
export const TEXTE_FICHE_PRISE = "Déjà sur EnCave : demande au propriétaire de t'ajouter (Réglages, Équipe)";

/* ---------- Les quatre premiers pas et le premier jour (D-099) ---------- */

/** Les quatre premiers pas, dans l'ordre : l'adresse est `/premiers-pas/<slug>/<pas>`. */
export const PAS_DE_DEPART = ["cave", "offre", "horaires", "lien"] as const;
export type PasDeDepart = (typeof PAS_DE_DEPART)[number];

/** Ce que la barre « Premiers pas : 2 sur 4 » et le titre de chaque pas disent. */
export const TITRES_PAS: Record<PasDeDepart, { titre: string; phrase: string }> = {
  cave: { titre: "Ta cave", phrase: "Ce que tes visiteurs voient en premier sur ta page." },
  offre: { titre: "Ta première offre", phrase: "Une seule suffit pour commencer. Tu pourras en ajouter d'autres." },
  horaires: { titre: "Tes horaires", phrase: "Quand les visiteurs peuvent venir pour" },
  lien: { titre: "Ton lien est prêt", phrase: "Tes visiteurs réservent ici. Mets-le sur ton site, sur Instagram ou sur ta porte." },
};

/** La durée de la première offre : bornes et pas du stepper, en minutes. */
export const DUREE_PREMIERE_OFFRE = { min: 15, max: 480, pas: 15, defaut: 60 } as const;
/** Les places par créneau de la première offre. */
export const PLACES_PREMIERE_OFFRE = { min: 1, max: 60, defaut: 8 } as const;
/** Le titre d'une offre tient en 120 caractères (fiche des offres). */
export const TITRE_OFFRE_MAX = 120;
/** L'adresse du caveau, au premier pas. */
export const ADRESSE_MAX = 200;

export const MESSAGES_PAS = {
  titre: "Donne un titre à ton offre.",
  titreLong: `Le titre tient en ${TITRE_OFFRE_MAX} caractères.`,
  prix: "Indique un prix.",
  prixIllisible: "Écris le prix en francs, par exemple 25 ou 25,50.",
  duree: `Choisis une durée entre ${DUREE_PREMIERE_OFFRE.min} minutes et ${DUREE_PREMIERE_OFFRE.max / 60} h.`,
  places: `Indique entre ${PLACES_PREMIERE_OFFRE.min} et ${PLACES_PREMIERE_OFFRE.max} places.`,
  autre: "Cette offre n'a pas pu être enregistrée : vérifie les champs.",
  langues: "Garde au moins une langue.",
  jours: "Choisis des jours entre lundi et dimanche.",
  adresse: `L'adresse tient en ${ADRESSE_MAX} caractères.`,
  sansHoraire: "Choisis au moins un jour et une heure pour ouvrir des créneaux.",
  heure: "Indique une heure, par exemple 10:00.",
  publication: "L'offre n'a pas pu être publiée : vérifie le titre, le prix et l'adresse de ta cave.",
  sansOffre: "Crée d'abord ta première offre.",
} as const;

/** Les entrées de « Pour aller plus loin » que la cave ouvre depuis Aujourd'hui (clé gardée dans `caves.pas_ouverts`). */
export const PAS_OUVRABLES = ["module", "messages"] as const;
export type PasOuvrable = (typeof PAS_OUVRABLES)[number];

/** La liste « Pour aller plus loin », dans l'ordre de la maquette. */
export const ENTREES_LISTE = ["offre", "paiement", "equipe", "module", "messages", "traduction"] as const;
export type EntreeListe = (typeof ENTREES_LISTE)[number];

export const TEXTES_LISTE: Record<EntreeListe, { titre: string; aide: string; titreFait?: string; fait?: string }> = {
  offre: { titre: "Mettre ta première offre en ligne", aide: "Une seule suffit pour commencer.", titreFait: "Ta première offre est en ligne", fait: "Fait." },
  paiement: { titre: "Encaisser en ligne", aide: "L'inscription chez Stripe est longue : prévois un moment calme." },
  equipe: { titre: "Ajouter ton équipe", aide: "Une secrétaire, un associé : chacun a son accès." },
  module: { titre: "Mettre le module sur ton site", aide: "Un bouton « Réserver » directement chez toi." },
  messages: { titre: "Relire tes messages", aide: "Ce que reçoit un visiteur après sa réservation." },
  traduction: { titre: "Traduire ta première offre", aide: "Pour tes visiteurs qui lisent l'allemand ou l'anglais." },
};

/** S11 — Tant qu'EnCave n'a pas validé la cave, sa page est fermée : son offre est prête, personne ne la voit encore. Une cave refusée lit les mêmes phrases : elles ne promettent rien. */
export const TEXTES_ATTENTE = {
  offre: "Offre prête : elle sera visible une fois ta cave validée.",
  offreSansCreneau: "Offre prête. Il lui faut un créneau à venir ; elle sera visible une fois ta cave validée.",
  offreSansPhoto: "Offre prête, mais la photo n'a pas pu être ajoutée. Ajoute-la sur la fiche de l'offre.",
  creneau: (titre: string) => `« ${titre} » est prête : elle sera réservable une fois ta cave validée.`,
  liste: { titre: "Ta première offre est prête", aide: "Visible une fois ta cave validée." },
  lien: "Ta page s'ouvrira aux visiteurs une fois ta cave validée. Tu peux préparer ton lien, ton code QR et ton site. Attends avant de les partager.",
} as const;

/** Le texte de la carte dorée selon l'état d'ouverture. */
export const TEXTES_OUVERTURE = {
  publier: { titre: "Publie ta première offre", phrase: "Une seule suffit : tes visiteurs pourront réserver dès qu'elle a des horaires.", bouton: "Créer mon offre" },
  horaires: { titre: "Ajoute tes horaires", phrase: "Ton offre est en ligne, mais sans créneau personne ne peut encore réserver.", bouton: "Ajouter mes horaires" },
  ouverte: { titre: "Ta cave est ouverte aux réservations", phrase: "Envoie ton lien à un ami ou mets-le sur ton site : la première réservation peut tomber aujourd'hui.", bouton: "Copier mon lien" },
} as const;
