/**
 * Les listes fermées du catalogue d'offres (E1).
 *
 * Ce sont des règles métier, pas des données de cave : elles viennent de la
 * référence produit (docs/produit/reference-encave.md, E1.2 à E1.10, principe 4)
 * et de la maquette validée (docs/maquettes/app/e-offres.js). Pour en changer,
 * on change la référence d'abord, puis ce fichier, puis la migration si l'énumération
 * existe aussi en base.
 *
 * Les valeurs propres à une cave (durée par défaut, délai par défaut, adresse…)
 * vivent dans la table `caves`, pas ici.
 */

/** E1.2 — Les cinq types d'offre. */
export const TYPES_OFFRE = ["degustation", "visite", "evenement", "groupe", "forfait"] as const;
export type TypeOffre = (typeof TYPES_OFFRE)[number];

export const LIBELLES_TYPE: Record<TypeOffre, string> = {
  degustation: "Dégustation",
  visite: "Visite",
  evenement: "Événement daté",
  groupe: "Groupe sur mesure",
  forfait: "Forfait",
};

/** Une phrase par type, sur les cartes de choix de la nouvelle offre (refonte, D-088). */
export const AIDES_TYPE: Record<TypeOffre, string> = {
  degustation: "Des vins à goûter, à heures fixes.",
  visite: "Les vignes ou la cave, à heures fixes.",
  evenement: "Une soirée ou une fête, à des dates précises.",
  groupe: "Pour une entreprise ou une famille, chiffré à la demande.",
  forfait: "Plusieurs choses ensemble, à un prix par groupe.",
};

/** E1.3 — Comment se calcule le prix. */
export const MODES_PRIX = ["par_personne", "forfait_groupe", "gratuit", "sur_devis"] as const;
export type ModePrix = (typeof MODES_PRIX)[number];

export const LIBELLES_MODE_PRIX: Record<ModePrix, string> = {
  par_personne: "Par personne",
  forfait_groupe: "Forfait par groupe",
  gratuit: "Gratuit",
  sur_devis: "Sur devis",
};

/** Un prix n'est exigé que pour ces modes. */
export const MODES_AVEC_PRIX: readonly ModePrix[] = ["par_personne", "forfait_groupe"];

/** Le calcul du prix proposé quand on choisit le type d'une nouvelle offre (refonte, D-088). */
export const MODE_PRIX_PAR_TYPE: Record<TypeOffre, ModePrix> = {
  degustation: "par_personne",
  visite: "par_personne",
  evenement: "par_personne",
  groupe: "sur_devis",
  forfait: "forfait_groupe",
};

/** E1.9 — Mode de confirmation. */
export const CONFIRMATIONS = ["immediate", "par_la_cave"] as const;
export type Confirmation = (typeof CONFIRMATIONS)[number];

export const LIBELLES_CONFIRMATION: Record<Confirmation, string> = {
  immediate: "Immédiate",
  par_la_cave: "Je valide chaque demande",
};

/** Quand la cave n'a pas encore choisi : un événement ne se confirme jamais sans elle (D-179), les autres suivent son réglage. */
export const confirmationSansChoix = (type: TypeOffre, reglage: Confirmation): Confirmation => (type === "evenement" ? "par_la_cave" : reglage);

/** Ce que chaque mode change pour le client, dit au moment de choisir et avant de publier. */
export const EFFETS_CONFIRMATION: Record<Confirmation, string> = {
  immediate: "Le client est confirmé tout de suite, sans ton accord, s'il reste de la place.",
  par_la_cave: "Le client attend ta réponse : tu dis oui ou non.",
};

/** Principe 4 : français, allemand, anglais côté visiteur. Le français est la langue de saisie. */
export const LANGUES = ["fr", "de", "en"] as const;
export type Langue = (typeof LANGUES)[number];
export const LANGUE_DE_SAISIE: Langue = "fr";

export const LIBELLES_LANGUE: Record<Langue, string> = {
  fr: "Français",
  de: "Allemand",
  en: "Anglais",
};

/**
 * État d'un texte dans une langue (E1.7) :
 * - `a_relire` : proposé par l'IA, jamais montré au visiteur ;
 * - `relu` : écrit ou validé par la cave.
 */
export const ETATS_TEXTE = ["a_relire", "relu"] as const;
export type EtatTexte = (typeof ETATS_TEXTE)[number];

/** E1.4 — Les durées auxquelles la dictée ramène ce que dit le vigneron, en minutes (la cave peut aussi écrire n'importe quelle durée). */
export const DUREES_PROPOSEES: readonly number[] = [30, 45, 60, 90, 120, 180, 240, 360];

/**
 * 3.2 (retest) — Les raccourcis du champ durée : quatre au plus, sinon « trop de badges ». Ce sont les durées de nos
 * dégustations et visites ; au-delà, la cave tape les minutes. Une durée vide reste « variable » (dit sous le champ).
 */
export const DUREES_RACCOURCIS: readonly number[] = [30, 60, 90, 120];

/** 3.2 — Une durée se saisit en minutes : de 5 minutes à une journée. Vide = durée variable. */
export const DUREE_OFFRE = { min: 5, max: 1440 } as const;

/** E1.9 — Délais minimum avant la visite, en heures. */
export const DELAIS_PROPOSES: readonly number[] = [0, 2, 4, 24, 48, 72];

/** E1.10 — Annulation gratuite jusqu'à, en heures avant la visite. */
export const ANNULATIONS_PROPOSEES: readonly number[] = [0, 24, 48, 72, 168];

/** Le plus grand prix d'une offre, d'une option ou d'un devis, en centimes. Au-delà, c'est une faute de frappe. */
export const PRIX_MAX_CENTIMES = 10_000_000;
