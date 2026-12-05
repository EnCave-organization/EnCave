/**
 * Les adresses de la landing, en un seul endroit.
 * Aucune adresse absolue : tout reste dans l'application, le contact vient de la configuration.
 */

/**
 * « Ouvrir ma cave » : un e-mail préparé à l'adresse de contact quand elle est donnée (NEXT_PUBLIC_CONTACT_EMAIL),
 * sinon la connexion. Une page de connexion perd un nouveau venu : on la garde seulement faute d'inscription libre-service.
 * Une fonction, pas une constante : la valeur se lit à chaque affichage, et les tests la changent.
 */
export function lienOuvrirCave(): string {
  const adresse = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return adresse ? `mailto:${adresse}?subject=${encodeURIComponent("Ouvrir ma cave sur EnCave")}` : "/connexion";
}

/** « Voir une démo » : le film d'une minute (D-102). */
export const LIEN_FILM_DEMO = "/demo";

/** La démo : la page de réservation de la cave fictive des Trois Murets. */
export const LIEN_DEMO = "/r/trois-murets";

/** « Déjà client ? Se connecter ». */
export const LIEN_CONNEXION = "/connexion";

/**
 * Adresse de contact (« Parler à Sam »), lue dans NEXT_PUBLIC_CONTACT_EMAIL.
 * Absente ou vide : on renvoie null et la landing n'affiche aucun contact, plutôt qu'un lien mort.
 */
export function lienContact(): string | null {
  const adresse = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  return adresse ? `mailto:${adresse}` : null;
}
