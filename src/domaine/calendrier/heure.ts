/**
 * L'heure suisse (règle E2 : « toutes les heures sont affichées en heure suisse »).
 * Un créneau s'écrit en date et heure locales (« 2026-12-15 », « 10:00 ») ; l'instant
 * réel ne se calcule que pour comparer (passé, délai, chevauchement). Seul module qui
 * convertit : aucun `Date` local ailleurs dans le calendrier.
 */
import { FUSEAU } from "@/domaine/offres/format";

/** « 2026-12-15 » */
export type DateLocale = string;
/** « 10:00 » */
export type HeureLocale = string;

const MINUTE = 60_000;
const JOUR = 86_400_000;

const lecteur = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSEAU,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function morceaux(instant: Date) {
  const p = Object.fromEntries(lecteur.formatToParts(instant).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, heure: `${p.hour}:${p.minute}` };
}

/** Décalage de l'heure suisse sur l'UTC à cet instant, en minutes (60 en hiver, 120 en été). */
function decalage(instant: number): number {
  const { date, heure } = morceaux(new Date(instant));
  return (enUtc(date, heure) - Math.floor(instant / MINUTE) * MINUTE) / MINUTE;
}

function enUtc(date: DateLocale, heure: HeureLocale): number {
  const [a, m, j] = date.split("-").map(Number);
  const [h, mi] = heure.split(":").map(Number);
  return Date.UTC(a, m - 1, j, h, mi);
}

/**
 * L'instant d'une date et d'une heure suisses. Une heure qui n'existe pas (saut du printemps)
 * donne `null` ; une heure qui existe deux fois (automne) donne la première.
 */
export function instantDepuis(date: DateLocale, heure: HeureLocale): Date | null {
  // Calcul pur et répété des centaines de fois par affichage (horizon de la cave) : on le garde en mémoire.
  const cle = `${date} ${heure}`;
  let t = memoire.get(cle);
  if (t === undefined) {
    if (memoire.size >= TAILLE_MEMOIRE) memoire.clear();
    t = calculerInstant(date, heure);
    memoire.set(cle, t);
  }
  return t === null ? null : new Date(t);
}

/** Assez pour plusieurs années de créneaux quart d'heure par quart d'heure ; vidée au-delà. */
const TAILLE_MEMOIRE = 50_000;
const memoire = new Map<string, number | null>();

function calculerInstant(date: DateLocale, heure: HeureLocale): number | null {
  const naif = enUtc(date, heure);
  const decalages = new Set([decalage(naif - JOUR / 2), decalage(naif + JOUR / 2)]);
  const possibles = [...decalages]
    .map((d) => naif - d * MINUTE)
    .filter((t) => {
      const m = morceaux(new Date(t));
      return m.date === date && m.heure === heure;
    })
    .sort((a, b) => a - b);
  return possibles.length ? possibles[0] : null;
}

export function dateLocale(instant: Date): DateLocale {
  return morceaux(instant).date;
}

export function heureLocale(instant: Date): HeureLocale {
  return morceaux(instant).heure;
}

/** Calcul sur le calendrier, sans fuseau : une date reste une date. */
export function ajouterJours(date: DateLocale, n: number): DateLocale {
  return new Date(enUtc(date, "00:00") + n * JOUR).toISOString().slice(0, 10);
}

/** 1 = lundi … 7 = dimanche. */
export function jourDeSemaine(date: DateLocale): number {
  return ((new Date(enUtc(date, "00:00")).getUTCDay() + 6) % 7) + 1;
}

export function lundiDe(date: DateLocale): DateLocale {
  return ajouterJours(date, 1 - jourDeSemaine(date));
}

/** Le premier jour du mois d'une date. */
export function debutDuMois(date: DateLocale): DateLocale {
  return `${date.slice(0, 7)}-01`;
}

/** Même jour du mois, `n` mois plus loin (ramené au 1er). */
export function ajouterMois(date: DateLocale, n: number): DateLocale {
  const [a, m] = date.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + n, 1));
  return d.toISOString().slice(0, 10);
}

/** « 2026-12-15 » valide (et existante). */
export function estDateLocale(v: string): v is DateLocale {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return new Date(enUtc(v, "00:00")).toISOString().slice(0, 10) === v;
}

/** « 10:00 », de 00:00 à 23:59. */
export function estHeureLocale(v: string): v is HeureLocale {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

/** Une heure comme on la tape : « 1430 », « 14:30 », « 14h30 », « 9 » ; `undefined` tant qu'elle n'en est pas une. */
export function lireHeureTapee(v: string): HeureLocale | undefined {
  const m = /^(\d{1,2})\s*[:hH.]?\s*(\d{2})?$/.exec(v.trim());
  const heure = m && `${m[1].padStart(2, "0")}:${m[2] ?? "00"}`;
  return heure && estHeureLocale(heure) ? heure : undefined;
}

export function minutesDe(heure: HeureLocale): number {
  const [h, m] = heure.split(":").map(Number);
  return h * 60 + m;
}

/* ---------- Autres fuseaux (E2.6 : lire les agendas d'Outlook et de Google) ---------- */

/** Une date et une heure « au mur », sans fuseau. */
export type Mural = { annee: number; mois: number; jour: number; heure: number; minute: number; seconde: number };

const lecteurs = new Map<string, Intl.DateTimeFormat | null>();

function lecteurDe(fuseau: string): Intl.DateTimeFormat | null {
  let l = lecteurs.get(fuseau);
  if (l === undefined) {
    try {
      l = new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    } catch {
      l = null;
    }
    lecteurs.set(fuseau, l);
  }
  return l;
}

/** Ce fuseau existe-t-il (nom IANA, « UTC »…) ? */
export function fuseauConnu(fuseau: string): boolean {
  return !!fuseau && lecteurDe(fuseau) !== null;
}

/** L'heure qu'il est au mur, dans ce fuseau, à cet instant. */
export function muralDepuis(instant: Date, fuseau: string): Mural {
  const l = lecteurDe(fuseau);
  if (!l) throw new Error("Fuseau inconnu.");
  const p = Object.fromEntries(l.formatToParts(instant).map((x) => [x.type, x.value]));
  return { annee: +p.year, mois: +p.month, jour: +p.day, heure: +p.hour, minute: +p.minute, seconde: +p.second };
}

/**
 * L'instant d'une heure au mur dans un fuseau. Une heure qui n'existe pas (saut du printemps) avance d'une heure ;
 * une heure qui existe deux fois (automne) donne la première.
 */
export function instantDepuisMural(m: Mural, fuseau: string): Date {
  const naif = Date.UTC(m.annee, m.mois - 1, m.jour, m.heure, m.minute, m.seconde);
  const decalageA = (t: number) => {
    const x = muralDepuis(new Date(t), fuseau);
    return Date.UTC(x.annee, x.mois - 1, x.jour, x.heure, x.minute, x.seconde) - Math.floor(t / 1000) * 1000;
  };
  const premier = naif - decalageA(naif - JOUR / 2);
  const second = naif - decalageA(naif + JOUR / 2);
  for (const t of premier <= second ? [premier, second] : [second, premier]) {
    const x = muralDepuis(new Date(t), fuseau);
    if (Date.UTC(x.annee, x.mois - 1, x.jour, x.heure, x.minute, x.seconde) === naif) return new Date(t);
  }
  // Heure inexistante : on garde le décalage d'avant le saut (l'heure avance).
  return new Date(Math.max(premier, second));
}
