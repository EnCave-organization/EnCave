import { enregistrementsCsv } from "./csv";
import { domaineCorrespond, domaineSite, normaliserSite } from "./regles";

export function avisInscription(nom: string, slug: string, email: string, siteRegistre: string | null, automatique: boolean, nomRegistre?: string | null, antecedent?: string | null) {
  const accord = !siteRegistre ? "sans site au registre" : domaineCorrespond(email, siteRegistre) ? "oui" : "non";
  return [
    automatique ? "Cave publiée automatiquement." : "Cave en attente de validation.",
    "Cave : " + nom,
    ...(antecedent ? [antecedent] : []),
    ...(nomRegistre && nomRegistre !== nom ? ["Nom du registre : " + nomRegistre] : []),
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
  "bretton", // cavedebretton.ch, domaine non enregistré au 24.12.2026
  "cave-du-vieux-pressoir-michel-reuse", // caveduvieuxpressoir-reuse-riddes.ch, domaine non enregistré au 24.12.2026
  "cri-du-merle", // cridumerle.ch, domaine non enregistré au 24.12.2026
  "orcyre", // orcyre.ch, domaine non enregistré au 24.12.2026
  "philippe-buthet", // buthet-vins.ch, domaine non enregistré au 24.12.2026
  "christophe-abbet", // abbet-vins.com, domaine non enregistré au 24.12.2026 (scan en .ch)
  "line-dorsaz", // projetdzegne.ch pointe vers Jimdo et ne répond plus au 24.12.2026
  "domaine-tsallin", // tsallin.ch sert une boutique en ligne sans rapport au 1.1.2027 : domaine racheté ou piraté
  "tsampehro", // clostsampehro.com (annuaire) réenregistré en mai 2026, sans site ; registre corrigé en clos-tsampehro.com, gardée ici au cas où l'annuaire serait réimporté
  "deux-cretes", // clavien.ch renvoie vers maisonbercoula.ch, autre exploitant, au 1.1.2027
  "les-combes", // cavelescombes.ch, enregistré mais sans DNS au 24.12.2026
]);

type SiteRegistre = { slug: string; site: string | null };

function classeDe(fiche: SiteRegistre, registre: SiteRegistre[]) {
  if (EXCEPTIONS.has(fiche.slug)) return "exception connue";
  if (!fiche.site) return "sans site";
  const domaine = domaineSite(fiche.site);
  if (!domaine || registre.some(f => f.slug !== fiche.slug && domaineSite(f.site) === domaine)) return "domaine tiers ou partagé";
  return "publiable automatiquement";
}

export function classerRegistre(csv: string) {
  const registre = enregistrementsCsv(csv).filter(f => f.slug && f.nom)
    .map(f => ({ slug: f.slug.trim(), site: normaliserSite(f.site ?? "") || null }));
  return registre.map(f => ({ ...f, domaine: domaineSite(f.site), classe: classeDe(f, registre) }));
}

function nomDistinctif(nom: string) {
  return nom.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim()
    .replace(/(?:^| )s *a(?: *r *l)?$/, "")
    .split(" ").filter(mot => mot !== "cave" && mot !== "domaine").join("");
}

export function publicationAutomatique(email: string, codeParEmail: boolean, nom: string, fiche: SiteRegistre & { nom: string }, registre: SiteRegistre[]) {
  const distinctif = nomDistinctif(nom);
  return codeParEmail && !!distinctif && distinctif === nomDistinctif(fiche.nom)
    && domaineCorrespond(email, fiche.site) && classeDe(fiche, registre) === "publiable automatiquement";
}

/** « aujourd'hui à 14:20 », « hier à 18:05 », sinon « le 24 décembre à 09:00 », à l'heure suisse. */
export function quandInscrite(depuis: Date, maintenant: Date): string {
  const zone = { timeZone: "Europe/Zurich" } as const;
  const jour = (d: Date) => Date.parse(d.toLocaleDateString("en-CA", zone));
  const heure = depuis.toLocaleTimeString("fr-CH", { ...zone, hour: "2-digit", minute: "2-digit" });
  const ecart = Math.round((jour(maintenant) - jour(depuis)) / 86_400_000);
  const quand = ecart === 0 ? "aujourd'hui" : ecart === 1 ? "hier" : `le ${depuis.toLocaleDateString("fr-CH", { ...zone, day: "numeric", month: "long" })}`;
  return `${quand} à ${heure}`;
}
