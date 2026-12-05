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

/** La recherche dans le registre : au moins 2 caractères, au plus 60, trois fiches au plus. */
export const RECHERCHE_MIN = 2;
export const RECHERCHE_MAX = 60;
export const RESULTATS_RECHERCHE_MAX = 3;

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
