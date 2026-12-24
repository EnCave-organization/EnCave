import { domaineCorrespond } from "./regles";

export function avisInscription(nom: string, slug: string, email: string, siteRegistre: string | null, automatique: boolean) {
  const accord = !siteRegistre ? "sans site au registre" : domaineCorrespond(email, siteRegistre) ? "oui" : "non";
  return [
    automatique ? "Cave publiée automatiquement." : "Cave en attente de validation.",
    "Cave : " + nom,
    "Adresse confirmée : " + email,
    "Site du registre : " + (siteRegistre ?? "aucun"),
    "Domaine concordant : " + accord,
    "Identifiant : " + slug,
  ].join("\n");
}

// Le site actuellement référencé ne permet pas d'identifier l'exploitant.
const EXCEPTIONS = new Set([
  "bourgeoisie-de-grimentz", // valdanniviers.ch, office du tourisme
  "domaine-de-chateauneuf", // vs.ch, canton et écoles
  "sonneur", // erwantapparel.ch, site tiers
  "satellites-of-love", // lehmanns.xyz, site tiers
  "caveau-des-vignerons", // dubois.ch, autre exploitant
]);

type SiteRegistre = { slug: string; site: string | null };

export function publicationAutomatique(email: string, codeParEmail: boolean, fiche: SiteRegistre, registre: SiteRegistre[]) {
  return codeParEmail && !EXCEPTIONS.has(fiche.slug) && domaineCorrespond(email, fiche.site)
    && !registre.some(f => f.slug !== fiche.slug && domaineCorrespond(email, f.site));
}
