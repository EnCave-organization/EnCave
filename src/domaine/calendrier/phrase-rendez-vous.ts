/**
 * Les rendez-vous d'une offre, dits en une phrase : la cave relit ses jours et ses heures, et une grille mal cochée se voit.
 * Fichier léger : le navigateur l'utilise aussi (pas de zod ici).
 */
import type { ModeDisponibilite } from "./choix";
import { heureParlee, jourParle, majuscule, personnesParlees, quandParle } from "./format";
import { estDateLocale, estHeureLocale, type DateLocale, type HeureLocale } from "./heure";
import { JOURS_SEMAINE } from "./regles";

export type RendezVous = {
  mode: ModeDisponibilite;
  horaires: readonly { jour: number; heure: HeureLocale }[];
  dates: readonly { date: DateLocale; heure: HeureLocale }[];
  /** `null` ou `NaN` (champ vide) : la phrase s'en passe. */
  capacite: number | null;
};

/**
 * Cinq lignes à 390 px. Mesuré le 30.12.2026 sur 20 000 phrases, dans le `.ec-well` des Disponibilités (318 px de large,
 * comme à l'étape 4 d'une offre) : la première phrase qui prend six lignes a 234 caractères.
 * À trois lignes (135), retirer une seule heure à la dégustation de la démo passait à la forme courte, « 11 rendez-vous
 * par semaine, du mardi au samedi » : elle cachait justement l'heure mal cochée, pour laquelle la phrase existe.
 */
export const LONGUEUR_MAX_PHRASE = 230;

const enumerer = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} et ${xs.at(-1)}` : xs[0]);
const aCesHeures = (heures: HeureLocale[]) => enumerer(heures.map((h) => `à\u00a0${heureParlee(h)}`));
const uniques = (xs: string[]) => [...new Set(xs)].sort();

/** « Jusqu'à 8 personnes à chaque fois. », « 1 personne à chaque fois. », rien si le nombre manque. */
function capaciteParlee(capacite: number | null, fois: string): string {
  if (!capacite || capacite < 1) return "";
  return ` ${capacite > 1 ? "Jusqu'à " : ""}${personnesParlees(capacite, 0)}${fois}.`;
}

/** « tous les jours », « du mardi au samedi », « le vendredi et le samedi » : une plage ne couvre jamais un jour absent. */
function joursParles(jours: number[]): string {
  if (jours.length === JOURS_SEMAINE.length) return "tous les jours";
  const nom = (jour: number) => JOURS_SEMAINE.find((j) => j.jour === jour)!.nom.toLowerCase();
  const suites: number[][] = [];
  for (const jour of jours) {
    if (suites.at(-1)?.at(-1) === jour - 1) suites.at(-1)!.push(jour);
    else suites.push([jour]);
  }
  return enumerer(suites.flatMap((s) => (s.length > 2 ? [`du ${nom(s[0])} au ${nom(s.at(-1)!)}`] : s.map((j) => `le ${nom(j)}`))));
}

/** « Le vendredi et le samedi à 10 h et à 16 h. Le dimanche à 10 h. », ou « 14 rendez-vous par semaine, du mardi au dimanche. » */
function phraseReguliers({ horaires, capacite }: RendezVous): string | null {
  const valides = horaires.filter((h) => estHeureLocale(h.heure));
  // Les jours dans l'ordre, chacun avec ses heures : ceux qui ont les mêmes se disent ensemble.
  const semaine = JOURS_SEMAINE.map(({ jour }) => ({ jour, heures: uniques(valides.filter((h) => h.jour === jour).map((h) => h.heure)) })).filter((j) => j.heures.length);
  if (!semaine.length) return null;
  const groupes = new Map<string, number[]>();
  for (const { jour, heures } of semaine) groupes.set(aCesHeures(heures), [...(groupes.get(aCesHeures(heures)) ?? []), jour]);
  const personnes = capaciteParlee(capacite, " à chaque fois");
  const phrase = [...groupes].map(([heures, jours]) => `${majuscule(joursParles(jours))} ${heures}.`).join(" ") + personnes;
  if (phrase.length <= LONGUEUR_MAX_PHRASE) return phrase;
  const total = semaine.reduce((n, j) => n + j.heures.length, 0);
  return `${total} rendez-vous par semaine, ${joursParles(semaine.map((j) => j.jour))}.${personnes}`;
}

/** « Samedi 9 janvier à 18 h. », ou « 3 dates, la première samedi 9 janvier à 18 h. » */
function phraseDates({ dates, capacite }: RendezVous, aujourdhui: DateLocale): string | null {
  const valides = dates.filter((d) => estDateLocale(d.date) && estHeureLocale(d.heure));
  if (!valides.length) return null;
  const jours = uniques(valides.map((d) => d.date));
  const [premier, ...suivants] = jours.filter((date) => date >= aujourdhui);
  if (!premier) return jours.length > 1 ? "Toutes les dates sont passées." : "La date est passée.";
  const heures = uniques(valides.filter((d) => d.date === premier).map((d) => d.heure));
  if (suivants.length) return `${suivants.length + 1} dates, la première ${quandParle(premier, heures[0], aujourdhui)}.${capaciteParlee(capacite, " à chaque fois")}`;
  return `${majuscule(jourParle(premier, aujourdhui))} ${aCesHeures(heures)}.${capaciteParlee(capacite, heures.length > 1 ? " à chaque fois" : "")}`;
}

/** `null` : rien à dire, l'écran garde son message d'aide. Le mode commande : ce que l'autre mode a laissé en base est ignoré. */
export function phraseRendezVous(r: RendezVous, aujourdhui: DateLocale): string | null {
  if (r.mode === "sur_demande") return null;
  return r.mode === "reguliers" ? phraseReguliers(r) : phraseDates(r, aujourdhui);
}
