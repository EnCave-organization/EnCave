/**
 * Qui édite EnCave : une seule source pour les mentions légales (LCD, art. 3 al. 1 let. s : identité, adresse, e-mail).
 * Données par Sam le 25.12.2026 pour être publiées. Le numéro d'aide des caves n'est pas ici : il vient de la configuration (`aide.ts`).
 */
export const EDITEUR = {
  marque: "EnCave",
  nom: "Samuel Coppey",
  rue: "route des Garettes 39",
  /** Déduit du siège d'EnCave (Fully), à confirmer par Sam. */
  localite: "1926 Fully, Suisse",
  email: "sam.copp8@gmail.com",
} as const;
