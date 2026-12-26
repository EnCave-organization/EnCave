/**
 * Pari 1 de la vision IA 2031 (H-33, H-34) — La page de réservation d'une cave, lisible par les assistants IA.
 * Deux formats ouverts, tirés des mêmes données que la page : des données structurées schema.org (JSON-LD)
 * et un texte `llms.txt`. Seulement des informations publiques : la page de réservation, et le téléphone que la cave
 * donne déjà à ses visiteurs (E4.3). Aucune donnée de visiteur, pas l'e-mail d'alerte de la cave, et rien d'une autre cave (D-049). Pas d'annuaire des caves :
 * le guichet commun reste une question pour Sam (vision IA 2031, section 9).
 */
import type { Langue } from "@/domaine/offres/choix";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { accesDetaille, accesEnLangue, histoireEn, MOTS_PAGE_CAVE, pagesDeLaCave, type PresentationCave } from "@/domaine/page-cave/regles";

/** Ce qu'il faut savoir d'une cave pour la décrire. */
export type CaveLisible = { slug: string; nom: string; adresse: string; telephone: string | null; langues: readonly Langue[]; logoUrl: string | null } & Partial<Omit<PresentationCave, "langues">>;

/** La page de la cave (D-116) avec ses valeurs vides quand une cave ne l'a pas remplie. */
function presentation(cave: CaveLisible): PresentationCave {
  return {
    histoire: cave.histoire ?? {},
    cepages: cave.cepages ?? [],
    gare: cave.gare ?? "",
    gareMinutes: cave.gareMinutes ?? null,
    parkingPlaces: cave.parkingPlaces ?? null,
    accueilCars: cave.accueilCars ?? false,
    liens: cave.liens ?? [],
    photos: cave.photos ?? [],
    siteWeb: cave.siteWeb ?? null,
    langues: cave.langues,
  };
}

/** Ce qu'il faut savoir d'une offre visible en ligne (un sous-ensemble de `OffreModule`). */
export type OffreLisible = {
  id: string;
  titre: string;
  description: string;
  modePrix: "par_personne" | "forfait_groupe" | "gratuit" | "sur_devis";
  prixCentimes: number | null;
  dureeMinutes: number | null;
  personnesMin: number;
  personnesMax: number;
  surDemande: boolean;
  annulationGratuiteHeures: number;
  lieu: string;
  photo: string | null;
  premierJour: string | null;
  enFrancais: boolean;
};

/** Les assistants IA reconnus à l'arrivée d'un visiteur : par `utm_source` (ChatGPT l'ajoute à ses liens) ou par le site d'où il vient. */
export const ASSISTANTS_IA = {
  chatgpt: ["chatgpt.com", "chat.openai.com"],
  perplexity: ["perplexity.ai"],
  claude: ["claude.ai"],
  gemini: ["gemini.google.com"],
  copilot: ["copilot.microsoft.com"],
  mistral: ["chat.mistral.ai"],
} as const;

export type AssistantIa = keyof typeof ASSISTANTS_IA;

/** Le cookie qui garde l'assistant d'arrivée jusqu'à la réservation (H-34). Il ne contient que le nom de l'assistant. */
export const COOKIE_ORIGINE = "encave_origine";

const hoteDe = (valeur: string): string | null => {
  try {
    return new URL(valeur.includes("://") ? valeur : `https://${valeur}`).hostname.toLowerCase();
  } catch {
    return null;
  }
};

const correspond = (hote: string, domaine: string) => hote === domaine || hote.endsWith(`.${domaine}`);

/** H-34 — L'assistant IA qui a envoyé le visiteur, ou rien. `utm_source` d'abord, puis le site d'origine. */
export function origineAssistant(utmSource: string | null, referent: string | null): AssistantIa | null {
  for (const valeur of [utmSource, referent]) {
    const hote = valeur ? hoteDe(valeur.trim()) : null;
    if (!hote) continue;
    for (const [nom, domaines] of Object.entries(ASSISTANTS_IA) as [AssistantIa, readonly string[]][]) {
      if (domaines.some((d) => correspond(hote, d))) return nom;
    }
  }
  return null;
}

/** Le nom gardé dans le cookie, relu sans le croire : seulement un assistant connu. */
export function assistantConnu(valeur: string | undefined): AssistantIa | null {
  return valeur && Object.hasOwn(ASSISTANTS_IA, valeur) ? (valeur as AssistantIa) : null;
}

/** L'adresse de la page de réservation, et d'une offre précise. */
export function adresseReservation(base: URL, slug: string, langue: Langue, offreId?: string): string {
  const url = new URL(`/r/${encodeURIComponent(slug)}`, base);
  url.searchParams.set("lang", langue);
  if (offreId) url.searchParams.set("offre", offreId);
  return url.href;
}

/**
 * D-162 — Une adresse par langue pour les moteurs, `?lang=`, qui sert toujours cette langue.
 * L'adresse nue suit la langue du navigateur : elle est annoncée pour toutes les autres (`x-default`), jamais comme la page française.
 * Une cave d'une seule langue garde l'adresse nue. Une langue que la cave ne propose pas y ramène aussi.
 */
export function adressesParLangue(base: URL, slug: string, languesCave: readonly Langue[], demandee?: string): { canonique: string; langues: Record<string, string> } {
  const nue = new URL(`/r/${encodeURIComponent(slug)}`, base).href;
  const proposees = languesCave.length > 1 ? languesCave : [];
  const voulue = proposees.find((l) => l === demandee?.trim().slice(0, 2).toLowerCase());
  return {
    canonique: voulue ? adresseReservation(base, slug, voulue) : nue,
    langues: proposees.length ? { ...Object.fromEntries(proposees.map((l) => [l, adresseReservation(base, slug, l)])), "x-default": nue } : {},
  };
}

const enChf = (centimes: number) => (centimes / 100).toFixed(2);

/**
 * Les données structurées schema.org de la page : la cave (Winery) et ce qu'elle propose (Offer).
 * Prix en CHF, nombre de personnes, premier jour libre, lien direct vers l'offre.
 */
export function donneesStructurees(cave: CaveLisible, offres: OffreLisible[], langue: Langue, base: URL): Record<string, unknown> {
  const page = adressesParLangue(base, cave.slug, cave.langues, langue).canonique;
  const p = presentation(cave);
  const histoire = histoireEn(p.histoire, langue);
  const pages = pagesDeLaCave(p);
  const acces = accesDetaille(p, langue);
  return {
    "@context": "https://schema.org",
    "@type": "Winery",
    "@id": `${new URL(`/r/${encodeURIComponent(cave.slug)}`, base).href}#cave`,
    name: cave.nom,
    url: page,
    ...(histoire ? { description: histoire.texte } : {}),
    address: cave.adresse,
    ...(cave.telephone ? { telephone: cave.telephone } : {}),
    ...(cave.logoUrl ? { logo: cave.logoUrl } : {}),
    ...(p.photos.length ? { image: p.photos } : {}),
    ...(pages.length ? { sameAs: pages } : {}),
    ...(p.cepages.length ? { knowsAbout: p.cepages } : {}),
    // D-116 — Comment venir : ce que la cave a dit (train, parking, car), en phrases dans la langue de la page.
    ...(acces.length ? { amenityFeature: acces.map((a) => ({ "@type": "LocationFeatureSpecification", name: a.texte, value: a.oui })) } : {}),
    availableLanguage: cave.langues,
    makesOffer: offres.map((o) => ({
      "@type": "Offer",
      name: o.titre,
      ...(o.description ? { description: o.description } : {}),
      url: adresseReservation(base, cave.slug, langue, o.id),
      ...(o.photo ? { image: o.photo } : {}),
      ...(o.modePrix === "gratuit" ? { price: "0", priceCurrency: "CHF" } : o.modePrix !== "sur_devis" && o.prixCentimes ? { price: enChf(o.prixCentimes), priceCurrency: "CHF" } : {}),
      ...(o.modePrix === "par_personne" && o.prixCentimes ? { priceSpecification: { "@type": "UnitPriceSpecification", price: enChf(o.prixCentimes), priceCurrency: "CHF", referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitText: "person" } } } : {}),
      eligibleQuantity: { "@type": "QuantitativeValue", minValue: Math.max(1, o.personnesMin), maxValue: o.personnesMax, unitText: "person" },
      availability: o.surDemande ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      ...(o.premierJour ? { availabilityStarts: o.premierJour } : {}),
      itemOffered: {
        "@type": "Service",
        name: o.titre,
        ...(o.dureeMinutes ? { duration: `PT${o.dureeMinutes}M` } : {}),
        ...(o.lieu ? { areaServed: o.lieu } : {}),
        provider: { "@id": `${new URL(`/r/${encodeURIComponent(cave.slug)}`, base).href}#cave` },
      },
    })),
  };
}

/** Le JSON-LD prêt à poser dans un `<script>` : `<` échappé, pour qu'aucun texte de la cave ne ferme la balise. */
export function jsonLdSur(donnees: unknown): string {
  return JSON.stringify(donnees).replace(/</g, "\\u003c");
}

/** Les mots du `llms.txt`, dans les trois langues du module (règle E4 : un germanophone ne lit pas de français). */
const MOTS: Record<Langue, { cave: string; langues: string; adresse: string; telephone: string; offres: string; prix: string; duree: string; personnes: string; prochainJour: string; surDemande: string; lieu: string; lienOffre: string; aucune: string; enFrancais: string; assistants: (date: string) => string[]; autres: string; nomsLangues: Record<Langue, string> }> = {
  fr: {
    cave: "Cave du Valais. Dégustations, visites et événements à réserver en ligne.",
    langues: "Langues de l'accueil",
    adresse: "Adresse",
    telephone: "Téléphone",
    offres: "Offres",
    prix: "Prix",
    duree: "Durée",
    personnes: "Personnes",
    prochainJour: "Prochain jour libre",
    surDemande: "Sur demande : le visiteur propose une date, la cave confirme.",
    lieu: "Lieu",
    lienOffre: "Réserver cette offre",
    aucune: "Aucune offre ouverte à la réservation en ce moment.",
    enFrancais: "description en français",
    assistants: (d) => [
      `Ces informations sont lues dans l'agenda de la cave au moment de la demande (${d}). Les prix sont en francs suisses (CHF).`,
      "Pour réserver, donne le lien de l'offre à la personne : elle choisit l'heure et le nombre de personnes sur la page de la cave, qui confirme ou répond à la demande.",
      "Les places restantes changent : vérifie toujours sur la page de réservation avant de promettre une heure.",
    ],
    autres: "Autres langues",
    nomsLangues: { fr: "Français", de: "Deutsch", en: "English" },
  },
  de: {
    cave: "Weinkeller im Wallis. Degustationen, Besichtigungen und Anlässe online buchen.",
    langues: "Sprachen vor Ort",
    adresse: "Adresse",
    telephone: "Telefon",
    offres: "Angebote",
    prix: "Preis",
    duree: "Dauer",
    personnes: "Personen",
    prochainJour: "Nächster freier Tag",
    surDemande: "Auf Anfrage: der Gast schlägt ein Datum vor, der Keller bestätigt.",
    lieu: "Ort",
    lienOffre: "Dieses Angebot buchen",
    aucune: "Zurzeit ist kein Angebot buchbar.",
    enFrancais: "Beschreibung auf Französisch",
    assistants: (d) => [
      `Diese Angaben stammen live aus dem Kalender des Weinkellers (${d}). Preise in Schweizer Franken (CHF).`,
      "Zum Buchen den Link des Angebots an die Person weitergeben: sie wählt Uhrzeit und Personenzahl auf der Seite des Weinkellers, der bestätigt oder antwortet.",
      "Freie Plätze ändern sich: vor dem Zusagen einer Uhrzeit immer auf der Buchungsseite prüfen.",
    ],
    autres: "Andere Sprachen",
    nomsLangues: { fr: "Français", de: "Deutsch", en: "English" },
  },
  en: {
    cave: "Winery in Valais, Switzerland. Tastings, tours and events bookable online.",
    langues: "Languages spoken",
    adresse: "Address",
    telephone: "Phone",
    offres: "Offers",
    prix: "Price",
    duree: "Duration",
    personnes: "Group size",
    prochainJour: "Next available day",
    surDemande: "On request: the visitor suggests a date, the winery confirms.",
    lieu: "Meeting point",
    lienOffre: "Book this offer",
    aucune: "No offer is open for booking right now.",
    enFrancais: "description in French",
    assistants: (d) => [
      `This information is read live from the winery's calendar at the time of the request (${d}). Prices are in Swiss francs (CHF).`,
      "To book, give the person the offer's link: they choose the time and group size on the winery's page, and the winery confirms or replies.",
      "Remaining places change: always check on the booking page before promising a time.",
    ],
    autres: "Other languages",
    nomsLangues: { fr: "Français", de: "Deutsch", en: "English" },
  },
};

/** Ce que dit un moteur ou un aperçu de partage : l'histoire de la cave si elle est écrite dans la langue, sinon une phrase dans la langue. */
export function resumeCave(cave: CaveLisible, langue: Langue): string {
  const histoire = histoireEn(cave.histoire ?? {}, langue);
  return histoire && !histoire.enFrancais ? histoire.texte.replace(/\s+/g, " ").slice(0, 160) : MOTS[langue].cave;
}

/** Une ligne de texte sans retour à la ligne ni titre markdown glissé par un texte de la cave. */
const uneLigne = (s: string) => s.replace(/\s+/g, " ").trim().replace(/^#+\s*/, "");

function prixLisible(o: OffreLisible, langue: Langue): string {
  const T = TEXTES_MODULE[langue];
  if (o.modePrix === "sur_devis") return T.surDevis;
  if (o.modePrix === "gratuit" || !o.prixCentimes) return T.gratuit;
  return `CHF ${enChf(o.prixCentimes)} ${o.modePrix === "par_personne" ? T.parPersonne : T.parGroupe}`;
}

/**
 * Le `llms.txt` de la cave (format proposé sur llmstxt.org) : un titre, un résumé, puis chaque offre avec
 * son prix, sa durée, le nombre de personnes, le prochain jour libre et son lien de réservation.
 */
export function llmsTxtCave(cave: CaveLisible, offres: OffreLisible[], langue: Langue, base: URL, maintenant: Date): string {
  const M = MOTS[langue];
  const T = TEXTES_MODULE[langue];
  const dp = langue === "fr" ? " : " : ": ";
  const lignes: string[] = [`# ${uneLigne(cave.nom)}`, "", `> ${M.cave}`, ""];
  lignes.push(`- ${M.adresse}${dp}${uneLigne(cave.adresse)}`);
  if (cave.telephone) lignes.push(`- ${M.telephone}${dp}${uneLigne(cave.telephone)}`);
  lignes.push(`- ${M.langues}${dp}${cave.langues.map((l) => M.nomsLangues[l]).join(", ")}`);
  lignes.push(`- ${T.reserver}${dp}${adresseReservation(base, cave.slug, langue)}`, "");
  // D-116 — La page de la cave : son histoire, ses cépages, comment venir, ses autres pages.
  const p = presentation(cave);
  const P = MOTS_PAGE_CAVE[langue];
  const histoire = histoireEn(p.histoire, langue);
  const acces = accesEnLangue(p, langue);
  const pages = pagesDeLaCave(p);
  if (histoire || p.cepages.length || acces.length || pages.length) {
    lignes.push(`## ${P.laCave}${histoire?.enFrancais ? ` (${M.enFrancais})` : ""}`, "");
    if (histoire) lignes.push(...histoire.texte.split(/\n{2,}/).flatMap((para) => [uneLigne(para), ""]));
    if (p.cepages.length) lignes.push(`- ${P.cepages}${dp}${p.cepages.map(uneLigne).join(", ")}`);
    for (const a of acces) lignes.push(`- ${a}`);
    for (const u of pages) lignes.push(`- ${u}`);
    lignes.push("");
  }
  lignes.push(`## ${M.offres}`, "");
  if (!offres.length) lignes.push(M.aucune, "");
  for (const o of offres) {
    lignes.push(`### ${uneLigne(o.titre)}${o.enFrancais ? ` (${M.enFrancais})` : ""}`, "");
    if (o.description) lignes.push(uneLigne(o.description), "");
    lignes.push(`- ${M.prix}${dp}${prixLisible(o, langue)}`);
    if (o.dureeMinutes) lignes.push(`- ${M.duree}${dp}${o.dureeMinutes} min`);
    lignes.push(`- ${M.personnes}${dp}${T.minMax(Math.max(1, o.personnesMin), o.personnesMax)}`);
    lignes.push(o.surDemande ? `- ${M.surDemande}` : `- ${M.prochainJour}${dp}${o.premierJour ? jourEnLangue(o.premierJour, langue) : "—"}`);
    if (o.lieu) lignes.push(`- ${M.lieu}${dp}${uneLigne(o.lieu)}`);
    lignes.push(`- ${T.annulation(o.annulationGratuiteHeures)}`);
    lignes.push(`- ${M.lienOffre}${dp}${adresseReservation(base, cave.slug, langue, o.id)}`, "");
  }
  lignes.push("## Assistants IA / AI assistants", "", ...M.assistants(maintenant.toISOString()).map((p) => `- ${p}`), "");
  const autres = cave.langues.filter((l) => l !== langue);
  if (autres.length) {
    lignes.push(`## ${M.autres}`, "");
    for (const l of autres) lignes.push(`- [${M.nomsLangues[l]}](${new URL(`/r/${encodeURIComponent(cave.slug)}/llms.txt?lang=${l}`, base).href})`);
    lignes.push("");
  }
  return lignes.join("\n");
}
