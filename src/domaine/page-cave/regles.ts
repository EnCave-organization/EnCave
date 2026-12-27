/**
 * D-116 — La page de la cave (`/r/<slug>`) : ce qu'un visiteur, un moteur de recherche ou un assistant IA
 * doit savoir avant de venir. Son histoire, ses cépages, comment venir (train, parking, car), les langues
 * de l'accueil, ses photos. Seulement ce que la cave écrit elle-même : pas d'avis, pas de texte caché.
 * Tout ce qui n'est pas du texte libre est structuré, pour se dire en français, allemand et anglais sans IA.
 */
import { LANGUES, type Langue } from "@/domaine/offres/choix";

export const REGLES_PAGE_CAVE = {
  histoireMax: 2000,
  cepagesMax: 15,
  cepageMax: 40,
  gareMax: 60,
  minutesMax: 180,
  placesMax: 999,
  liensMax: 5,
  lienMax: 300,
  photosMax: 6,
} as const;

/** Ce que la page montre de la cave, en plus de son nom, de son adresse et de ses offres. */
export type PresentationCave = {
  histoire: Partial<Record<Langue, string>>;
  cepages: string[];
  gare: string;
  gareMinutes: number | null;
  parkingPlaces: number | null;
  accueilCars: boolean;
  liens: string[];
  photos: string[];
  siteWeb: string | null;
  langues: readonly Langue[];
};

/** Ce que la cave a saisi, refusé avec une phrase qu'elle comprend. */
export class PresentationRefusee extends Error {}

const propre = (v: string) => v.replace(/\s+/g, " ").trim();

/** Les cépages, séparés par des virgules ou des retours à la ligne ; doublons retirés, sans tenir compte des majuscules. */
export function lireCepages(brut: string): string[] {
  const vus = new Set<string>();
  const cepages: string[] = [];
  for (const morceau of brut.split(/[,;\n]/)) {
    const c = propre(morceau);
    if (!c) continue;
    if (c.length > REGLES_PAGE_CAVE.cepageMax) throw new PresentationRefusee(`« ${c.slice(0, 20)}… » est trop long pour un cépage.`);
    if (vus.has(c.toLowerCase())) continue;
    vus.add(c.toLowerCase());
    cepages.push(c);
  }
  if (cepages.length > REGLES_PAGE_CAVE.cepagesMax) throw new PresentationRefusee(`${REGLES_PAGE_CAVE.cepagesMax} cépages au plus.`);
  return cepages;
}

/** Une adresse web publique en https (on ajoute « https:// » s'il manque). Refusée sinon. */
export function lireLien(brut: string): string {
  const v = brut.trim();
  if (v.length > REGLES_PAGE_CAVE.lienMax) throw new PresentationRefusee("Une adresse est trop longue.");
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`);
  } catch {
    throw new PresentationRefusee(`« ${v.slice(0, 40)} » n'est pas une adresse web.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new PresentationRefusee(`« ${v.slice(0, 40)} » n'est pas une adresse web.`);
  if (!url.hostname.includes(".") || url.username || url.password) throw new PresentationRefusee(`« ${v.slice(0, 40)} » n'est pas une adresse web.`);
  url.protocol = "https:";
  return url.href;
}

/** Les liens, un par ligne (Instagram, Facebook…). */
export function lireLiens(brut: string): string[] {
  const liens = [...new Set(brut.split(/\s*\n\s*/).filter((l) => l.trim()).map(lireLien))];
  if (liens.length > REGLES_PAGE_CAVE.liensMax) throw new PresentationRefusee(`${REGLES_PAGE_CAVE.liensMax} liens au plus.`);
  return liens;
}

/** Un nombre entier saisi, ou rien. */
export function lireEntier(brut: string, max: number, libelle: string): number | null {
  const v = brut.trim();
  if (!v) return null;
  if (!/^\d{1,4}$/.test(v) || Number(v) > max) throw new PresentationRefusee(`${libelle} : un nombre entre 0 et ${max}.`);
  return Number(v);
}

/** Les jours cochés (1 = lundi … 7 = dimanche), rangés et sans doublon ; aucun : la cave ne l'a pas dit. */
export function lireJours(bruts: readonly string[]): number[] | null {
  if (!bruts.every((j) => /^[1-7]$/.test(j))) throw new PresentationRefusee("Choisis les jours dans la liste.");
  return bruts.length ? [...new Set(bruts.map(Number))].sort((a, b) => a - b) : null;
}

/** L'histoire d'une langue : espaces de fin retirés, paragraphes gardés. */
export function lireHistoire(brut: string): string {
  const v = brut.replace(/\r\n/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (v.length > REGLES_PAGE_CAVE.histoireMax) throw new PresentationRefusee(`L'histoire tient en ${REGLES_PAGE_CAVE.histoireMax} caractères.`);
  return v;
}

/** L'histoire dans la langue du visiteur ; sinon en français, signalée comme telle (comme une offre pas encore traduite). */
export function histoireEn(histoire: Partial<Record<Langue, string>>, langue: Langue): { texte: string; enFrancais: boolean } | null {
  const ici = histoire[langue]?.trim();
  if (ici) return { texte: ici, enFrancais: false };
  const fr = histoire.fr?.trim();
  return fr ? { texte: fr, enFrancais: langue !== "fr" } : null;
}

/** Les mots de la page, dans les trois langues du module (règle E4 : un germanophone ne lit pas de français). */
export const MOTS_PAGE_CAVE: Record<
  Langue,
  {
    laCave: string;
    cepages: string;
    venir: string;
    langues: string;
    photo: (n: number, nom: string) => string;
    train: (gare: string, minutes: number | null) => string;
    parking: (places: number) => string;
    cars: string;
    nomsLangues: Record<Langue, string>;
    suivre: string;
  }
> = {
  fr: {
    laCave: "La cave",
    cepages: "Cépages",
    venir: "Venir",
    langues: "On vous accueille en",
    photo: (n, nom) => `${nom}, photo ${n}`,
    train: (g, m) => (m !== null ? `En train : gare de ${g}, à ${m} min à pied.` : `En train : gare de ${g}.`),
    parking: (n) => (n > 0 ? `Parking : ${n} ${n > 1 ? "places" : "place"} à la cave.` : "Pas de parking à la cave."),
    cars: "Accès possible en car pour les groupes.",
    nomsLangues: { fr: "français", de: "allemand", en: "anglais" },
    suivre: "Site et réseaux",
  },
  de: {
    laCave: "Die Kellerei",
    cepages: "Rebsorten",
    venir: "Anreise",
    langues: "Wir empfangen Sie auf",
    photo: (n, nom) => `${nom}, Foto ${n}`,
    train: (g, m) => (m !== null ? `Mit dem Zug: Bahnhof ${g}, ${m} Min. zu Fuss.` : `Mit dem Zug: Bahnhof ${g}.`),
    parking: (n) => (n > 0 ? `Parkplätze: ${n} bei der Kellerei.` : "Keine Parkplätze bei der Kellerei."),
    cars: "Für Gruppen mit dem Reisebus erreichbar.",
    nomsLangues: { fr: "Französisch", de: "Deutsch", en: "Englisch" },
    suivre: "Website und soziale Netzwerke",
  },
  en: {
    laCave: "The winery",
    cepages: "Grape varieties",
    venir: "Getting here",
    langues: "We welcome you in",
    photo: (n, nom) => `${nom}, photo ${n}`,
    train: (g, m) => (m !== null ? `By train: ${g} station, ${m} min walk.` : `By train: ${g} station.`),
    parking: (n) => (n > 0 ? `Parking: ${n} ${n > 1 ? "spaces" : "space"} at the winery.` : "No parking at the winery."),
    cars: "Coaches welcome for groups.",
    nomsLangues: { fr: "French", de: "German", en: "English" },
    suivre: "Website and social media",
  },
};

/** Comment venir, dans la langue du visiteur : chaque phrase, et si elle dit oui (« pas de parking » dit non). Rien de ce que la cave n'a pas dit. */
export function accesDetaille(p: Pick<PresentationCave, "gare" | "gareMinutes" | "parkingPlaces" | "accueilCars">, langue: Langue): { texte: string; oui: boolean }[] {
  const M = MOTS_PAGE_CAVE[langue];
  return [
    p.gare.trim() ? { texte: M.train(p.gare.trim(), p.gareMinutes), oui: true } : null,
    p.parkingPlaces !== null ? { texte: M.parking(p.parkingPlaces), oui: p.parkingPlaces > 0 } : null,
    p.accueilCars ? { texte: M.cars, oui: true } : null,
  ].filter((x): x is { texte: string; oui: boolean } => x !== null);
}

export const accesEnLangue = (p: Parameters<typeof accesDetaille>[0], langue: Langue): string[] => accesDetaille(p, langue).map((a) => a.texte);

/** « On vous accueille en français et en allemand. » */
export function languesEnLangue(langues: readonly Langue[], langue: Langue): string | null {
  const noms = LANGUES.filter((l) => langues.includes(l)).map((l) => MOTS_PAGE_CAVE[langue].nomsLangues[l]);
  if (!noms.length) return null;
  const et = { fr: " et ", de: " und ", en: " and " }[langue];
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(", ")}${et}${noms.at(-1)}` : noms[0];
  return `${MOTS_PAGE_CAVE[langue].langues} ${liste}.`;
}

/** Les pages de la cave ailleurs sur le web : le site, puis les autres liens. */
export function pagesDeLaCave(p: Pick<PresentationCave, "siteWeb" | "liens">): string[] {
  return [...new Set([p.siteWeb?.trim() || null, ...p.liens].filter((x): x is string => !!x))];
}

/** Le nom lisible d'un lien (« instagram.com », « www.cave.ch » → « cave.ch »). */
export function nomDuLien(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** La page a-t-elle quelque chose à montrer en plus des offres ? */
export function presentationVide(p: PresentationCave): boolean {
  return !Object.values(p.histoire).some((t) => t?.trim()) && !p.cepages.length && !accesEnLangue(p, "fr").length && !p.photos.length && !pagesDeLaCave(p).length;
}
