/**
 * Les adresses de la landing, en un seul endroit.
 * Aucune adresse absolue : tout reste dans l'application, le contact vient de la configuration.
 */

/**
 * « Essayer » : l'inscription en libre-service (D-099), sans passer par Sam.
 * Une fonction, pas une constante, pour rester l'unique endroit où la landing choisit cette adresse.
 */
export function lienOuvrirCave(): string {
  return "/inscription";
}

/** Les pages légales d'EnCave, acceptées à l'ouverture d'une cave (D-099). */
export const LIEN_CONDITIONS = "/conditions";
export const LIEN_CONFIDENTIALITE = "/confidentialite";

/** « Déjà client ? Se connecter ». */
export const LIEN_CONNEXION = "/connexion";

/**
 * Adresse de contact (« Nous écrire »), lue dans NEXT_PUBLIC_CONTACT_EMAIL.
 * Absente ou vide : on renvoie null et la landing n'affiche aucun contact, plutôt qu'un lien mort.
 */
export function lienContact(): string | null {
  const adresse = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return adresse ? `mailto:${adresse}` : null;
}
