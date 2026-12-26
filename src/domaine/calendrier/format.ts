/**
 * Comment les dates du calendrier s'écrivent à l'écran (design system, voix) :
 * « mardi 8 décembre », « Demain, 10:00 », heures en « 15:00 », toujours en heure suisse.
 */
import { LOCALE_INTERFACE } from "@/domaine/offres/format";
import { ajouterJours, type DateLocale } from "./heure";
import type { Creneau, EtatCreneau } from "./regles";

// Une date locale est lue à midi UTC : aucun fuseau ne peut la déplacer d'un jour.
const aMidi = (date: DateLocale) => new Date(`${date}T12:00:00Z`);
const long = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
const court = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });
const jourCourt = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: "UTC", weekday: "short" });
const mois = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: "UTC", month: "long", year: "numeric" });
const moisCourt = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: "UTC", month: "long" });

export const majuscule = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** « Mardi 8 décembre » ; dans une phrase : « mardi 8 décembre ». */
export function libelleJour(date: DateLocale, { debutDePhrase = true } = {}): string {
  const texte = long.format(aMidi(date));
  return debutDePhrase ? majuscule(texte) : texte;
}

/** « Mardi 8 décembre », ou « Du mardi 8 au jeudi 10 décembre » pour une plage. */
export function libellePlage(du: DateLocale, au: DateLocale): string {
  if (du === au) return libelleJour(du);
  return `Du ${libelleJour(du, { debutDePhrase: false })} au ${libelleJour(au, { debutDePhrase: false })}`;
}

/** « Aujourd'hui », « Demain », sinon « mar. 8 déc. » */
export function libelleJourRelatif(date: DateLocale, aujourdhui: DateLocale): string {
  if (date === aujourdhui) return "Aujourd'hui";
  if (date === ajouterJours(aujourdhui, 1)) return "Demain";
  return majuscule(court.format(aMidi(date)));
}

/** L'année en plus quand ce n'est pas la nôtre : la cave note jusqu'à deux ans d'avance, « Sam. 4 sept. » ne suffit pas. */
export function avecAnnee(libelle: string, date: DateLocale, aujourdhui: DateLocale): string {
  // « Demain » se passe d'année, même le 31 décembre.
  return date.slice(0, 4) === aujourdhui.slice(0, 4) || date === ajouterJours(aujourdhui, 1) ? libelle : `${libelle} ${date.slice(0, 4)}`;
}

/** La pastille d'un jour proche : « Auj. », « Demain », puis « Sam 12 » (jour de la semaine et numéro, sans point). */
export function libellePuceJour(date: DateLocale, aujourdhui: DateLocale): string {
  if (date === aujourdhui) return "Auj.";
  if (date === ajouterJours(aujourdhui, 1)) return "Demain";
  return `${majuscule(jourCourt.format(aMidi(date)).replace(".", ""))} ${Number(date.slice(8, 10))}`;
}

/** « Décembre 2026 » */
export function libelleMois(date: DateLocale): string {
  return majuscule(mois.format(aMidi(date)));
}

/** « Semaine du 7 au 13 décembre », « Semaine du 28 décembre au 3 janvier » */
export function libelleSemaine(lundi: DateLocale): string {
  const dimanche = ajouterJours(lundi, 6);
  const j = (d: DateLocale) => Number(d.slice(8, 10));
  const m = (d: DateLocale) => moisCourt.format(aMidi(d));
  const debut = lundi.slice(5, 7) === dimanche.slice(5, 7) ? `${j(lundi)}` : `${j(lundi)} ${m(lundi)}`;
  return `Semaine du ${debut} au ${j(dimanche)} ${m(dimanche)}`;
}

/** Ce qu'un créneau dit de lui-même, quand il n'est pas simplement ouvert. */
export function libelleEtatCreneau(c: Pick<Creneau, "etat" | "motif">): string | null {
  const libelles: Record<EtatCreneau, string | null> = {
    ouvert: null,
    complet: "Complet",
    bloque: `Bloqué : ${c.motif ?? ""}`,
    ferme: `Fermé : ${c.motif ?? ""}`,
    occupe: "Pas proposé : une offre incompatible est réservée",
    trop_proche: "Trop proche pour être réservé",
    passe: "Passé",
    externe: "Occupé dans un agenda relié",
  };
  return libelles[c.etat];
}
