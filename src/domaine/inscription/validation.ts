import { domaineCorrespond } from "./regles";

export function avisInscription(nom: string, slug: string, email: string, siteRegistre: string | null) {
  const automatique = domaineCorrespond(email, siteRegistre);
  const accord = !siteRegistre ? "sans site au registre" : automatique ? "oui" : "non";
  return [
    automatique ? "Cave publiée automatiquement." : "Cave en attente de validation.",
    "Cave : " + nom,
    "Adresse confirmée : " + email,
    "Site du registre : " + (siteRegistre ?? "aucun"),
    "Domaine concordant : " + accord,
    "Identifiant : " + slug,
  ].join("\n");
}
