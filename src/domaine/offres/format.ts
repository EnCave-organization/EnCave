/**
 * Comment les valeurs d'une offre s'écrivent à l'écran.
 * Règles de voix du design system (docs/design-system/project/README.md) :
 * prix en « 25 CHF », TVA incluse ; heures en « 15:00 ».
 */
import { LIBELLES_MODE_PRIX, type ModePrix } from "./choix";
import type { Offre } from "./regles";

/** Heure suisse partout (design system, voix ; docs/technique/architecture.md, tâches planifiées). */
export const FUSEAU = "Europe/Zurich";
/** Dates de l'interface de la cave, en français de Suisse. */
export const LOCALE_INTERFACE = "fr-CH";

/** « 15.10.2026 », en heure suisse. */
export function formaterDate(date: Date): string {
  return date.toLocaleDateString(LOCALE_INTERFACE, { timeZone: FUSEAU });
}

/** « 5 déc., 14:30 », en heure suisse : l'instant d'un envoi, d'un paiement ou d'une ligne d'historique. */
export const FORMAT_INSTANT = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: FUSEAU, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const CHF = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 2500 → « 25 CHF » ; 2550 → « 25.50 CHF ». */
export function formaterChf(centimes: number): string {
  if (centimes % 100 === 0) return `${centimes / 100} CHF`;
  return `${CHF.format(centimes / 100)} CHF`;
}

/** Le prix d'une offre en deux morceaux : le montant et sa base. */
export function libellePrix(offre: Pick<Offre, "modePrix" | "prixCentimes">): [string, string] {
  const modes: Record<ModePrix, [string, string]> = {
    par_personne: [offre.prixCentimes ? formaterChf(offre.prixCentimes) : "Prix à indiquer", "par personne"],
    forfait_groupe: [offre.prixCentimes ? formaterChf(offre.prixCentimes) : "Prix à indiquer", "le groupe"],
    gratuit: [LIBELLES_MODE_PRIX.gratuit, ""],
    sur_devis: [LIBELLES_MODE_PRIX.sur_devis, ""],
  };
  return modes[offre.modePrix];
}

/** 90 → « 1 h 30 » ; 45 → « 45 min » ; null → « Durée variable ». */
export function libelleDuree(minutes: number | null): string {
  if (minutes === null) return "Durée variable";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

function enHeuresOuJours(heures: number): string {
  if (heures >= 48 && heures % 24 === 0) return `${heures / 24} jours`;
  return heures === 1 ? "1 heure" : `${heures} heures`;
}

/** E1.9 — 0 → « Aucun » ; 2 → « 2 heures » ; 72 → « 3 jours ». */
export function libelleDelai(heures: number): string {
  return heures === 0 ? "Aucun" : enHeuresOuJours(heures);
}

/** E1.10 — 0 → « La dernière minute » ; 168 → « 7 jours avant ». */
export function libelleAnnulation(heures: number): string {
  return heures === 0 ? "La dernière minute" : `${enHeuresOuJours(heures)} avant`;
}

/** « 2 à 12 personnes », ou « 4 personnes » si min = max. */
export function libellePersonnes(min: number, max: number): string {
  return min === max ? `${min} personnes` : `${min} à ${max} personnes`;
}
