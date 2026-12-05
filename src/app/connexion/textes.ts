import { CODE_VALIDITE_MINUTES } from "@/domaine/connexion/choix";

/** Les messages d'erreur de l'écran « Entrer » (connexion et inscription), par `?erreur=`. */
export const ERREURS: Record<string, string> = {
  email: "Cette adresse e-mail n'est pas valable.",
  trop: "Trop de codes demandés. Réessaie dans une heure.",
  envoi: "L'e-mail n'a pas pu partir. Réessaie dans un instant.",
  expire: `Ce code n'est plus valable : trop d'essais, ou plus de ${CODE_VALIDITE_MINUTES} minutes. Demande-en un nouveau.`,
};

/** D'où vient la personne : l'écran est le même, les retours d'erreur reviennent au même endroit. */
export type Depuis = "connexion" | "inscription";

export function cheminDe(depuis: string | null | undefined): "/connexion" | "/inscription" {
  return depuis === "inscription" ? "/inscription" : "/connexion";
}
