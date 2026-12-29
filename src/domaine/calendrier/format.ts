/**
 * Comment les dates du calendrier s'écrivent à l'écran (design system, voix) :
 * « mardi 8 décembre », « Demain, 10:00 », heures en « 15:00 », toujours en heure suisse.
 */
import { LOCALE_INTERFACE } from "@/domaine/offres/format";
import { ajouterJours, ajouterMois, type DateLocale, type HeureLocale } from "./heure";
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

/* Les mots qu'on dit au client : « 10 h » dans une phrase, « 10:00 » dans une grille ou un champ. Les espaces insécables gardent « 9 janvier » et « 10 h » entiers à la ligne. */

/** « 10 h », « 14 h 30 », « 9 h 05 » */
export function heureParlee(heure: HeureLocale): string {
  const [h, m] = heure.split(":");
  return `${Number(h)}\u00a0h${m === "00" ? "" : `\u00a0${m}`}`;
}

/** Au-delà, « samedi 9 janvier » laisse un doute : on dit l'année. */
const MOIS_SANS_ANNEE = 10;

/** « samedi 9 janvier », « demain, mercredi 30 décembre » ; en court, « demain ». */
export function jourParle(date: DateLocale, aujourdhui: DateLocale, { court = false } = {}): string {
  const jour = libelleJour(date, { debutDePhrase: false }).replace(/(\d+) /, "$1\u00a0");
  const proche = date === aujourdhui ? "aujourd'hui" : date === ajouterJours(aujourdhui, 1) ? "demain" : null;
  if (proche) return court ? proche : `${proche}, ${jour}`;
  const limite = (mois: number) => ajouterMois(aujourdhui, mois).slice(0, 7) + aujourdhui.slice(7);
  return date > limite(MOIS_SANS_ANNEE) || date < limite(-MOIS_SANS_ANNEE) ? `${jour}\u00a0${date.slice(0, 4)}` : jour;
}

/** « samedi 9 janvier à 10 h » */
export function quandParle(date: DateLocale, heure: HeureLocale, aujourdhui: DateLocale, options?: { court?: boolean }): string {
  return `${jourParle(date, aujourdhui, options)} à\u00a0${heureParlee(heure)}`;
}

/** « 2 personnes », « 2 adultes et 1 enfant » */
export function personnesParlees(adultes: number, enfants: number): string {
  const compter = (n: number, mot: string) => `${n}\u00a0${mot}${n > 1 ? "s" : ""}`;
  return enfants ? `${compter(adultes, "adulte")} et ${compter(enfants, "enfant")}` : compter(adultes, "personne");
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
