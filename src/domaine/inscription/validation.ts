import { domaineCorrespond } from "./regles";

export function avisInscription(nom: string, slug: string, email: string, siteRegistre: string | null) {
  const accord = !siteRegistre ? "sans site au registre" : domaineCorrespond(email, siteRegistre) ? "oui" : "non";
  return [
    "Cave : " + nom,
    "Adresse confirmée : " + email,
    "Site du registre : " + (siteRegistre ?? "aucun"),
    "Domaine concordant : " + accord,
    "Identifiant : " + slug,
  ].join("\n");
}
