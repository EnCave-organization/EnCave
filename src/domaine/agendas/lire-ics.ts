/**
 * E2.6 — Lire un agenda iCal (Google, Outlook) : les rendez-vous qui occupent la cave dans une fenêtre.
 * Le texte est lu par `ical.js` (seulement ici, côté serveur) ; les heures sont converties par `heure.ts`,
 * un rendez-vous mal formé est écarté sans faire échouer les autres.
 */
import ICAL from "ical.js";
import { ajouterJours, instantDepuis, instantDepuisMural, muralDepuis, type Mural } from "@/domaine/calendrier/heure";
import { EVENEMENTS_MAX, ITERATIONS_MAX, type EvenementExterne } from "./choix";
import { fuseauDe } from "./fuseaux";

export type FenetreLecture = { du: Date; au: Date };
export type ResultatLecture = { ok: true; evenements: EvenementExterne[]; tronque: boolean } | { ok: false; erreur: "pas_un_agenda" };

type Jcal = [string, unknown[][], unknown[]?];
type Propriete = [string, Record<string, string>, string, ...unknown[]];

/** Une date ou une date-heure telle que le fichier l'écrit. */
type Valeur = { journee: boolean; utc: boolean; tzid?: string; mur: Mural };

const JOUR = 86_400_000;
const TITRE_MAX = 200;

function proprietes(vevent: Jcal): Propriete[] {
  return vevent[1] as Propriete[];
}
function premiere(vevent: Jcal, nom: string): Propriete | undefined {
  return proprietes(vevent).find((p) => p[0] === nom);
}
function texteDe(vevent: Jcal, nom: string): string | undefined {
  const v = premiere(vevent, nom)?.[3];
  return typeof v === "string" ? v : undefined;
}

function lireValeur(p: Propriete, brut: unknown = p[3]): Valeur {
  if (typeof brut !== "string") throw new Error("valeur illisible");
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(Z?))?$/.exec(brut);
  if (!m) throw new Error("date illisible");
  const mur: Mural = { annee: +m[1], mois: +m[2], jour: +m[3], heure: +(m[4] ?? 0), minute: +(m[5] ?? 0), seconde: +(m[6] ?? 0) };
  if (mur.mois < 1 || mur.mois > 12 || mur.jour < 1 || mur.jour > 31 || mur.heure > 23 || mur.minute > 59 || mur.seconde > 60) throw new Error("date impossible");
  return { journee: m[4] === undefined, utc: m[7] === "Z", tzid: p[1]?.tzid, mur };
}

type Contexte = { lieux: ReadonlyMap<string, string> };

/** Le fuseau dans lequel le mur d'une valeur se lit. */
function fuseauValeur(v: Valeur, c: Contexte): string {
  return v.utc ? "UTC" : fuseauDe(v.tzid, c.lieux);
}

function instantValeur(v: Valeur, c: Contexte): Date {
  if (v.journee) return instantDepuis(dateTexte(v.mur), "00:00") ?? new Date(Date.UTC(v.mur.annee, v.mur.mois - 1, v.mur.jour));
  return instantDepuisMural(v.mur, fuseauValeur(v, c));
}

const dateTexte = (m: Pick<Mural, "annee" | "mois" | "jour">) => `${String(m.annee).padStart(4, "0")}-${String(m.mois).padStart(2, "0")}-${String(m.jour).padStart(2, "0")}`;

/** Le minuit suisse d'une date, `n` jours plus loin. */
function minuitSuisse(date: string, n = 0): Date {
  return instantDepuis(ajouterJours(date, n), "00:00")!;
}

/** Une clé stable pour reconnaître une occurrence (EXDATE, RECURRENCE-ID) : l'instant, ou la date d'une journée entière. */
function cle(v: Valeur, c: Contexte): string {
  return v.journee ? `j:${dateTexte(v.mur)}` : `t:${instantValeur(v, c).getTime()}`;
}

type Brut = {
  uid: string;
  debut: Valeur;
  fin?: Valeur;
  dureeMs?: number;
  rrule?: Record<string, unknown>;
  exdates: Valeur[];
  recurrenceId?: Valeur;
  titre: string | null;
};

const ignore = (e: Jcal): boolean => {
  const majuscule = (nom: string) => (texteDe(e, nom) ?? "").trim().toUpperCase();
  return majuscule("transp") === "TRANSPARENT" || majuscule("x-microsoft-cdo-busystatus") === "FREE" || majuscule("status") === "CANCELLED";
};

function lireBrut(e: Jcal, indice: number): Brut {
  const uid = (texteDe(e, "uid") ?? `sans-uid-${indice}`).trim();
  const pDebut = premiere(e, "dtstart");
  if (!pDebut) throw new Error("pas de début");
  const debut = lireValeur(pDebut);
  const pFin = premiere(e, "dtend");
  const pDuree = premiere(e, "duration");
  const pRec = premiere(e, "recurrence-id");
  const classe = (texteDe(e, "class") ?? "").trim().toUpperCase();
  const titre = classe === "PRIVATE" || classe === "CONFIDENTIAL" ? null : ((texteDe(e, "summary") ?? "").trim().slice(0, TITRE_MAX) || null);
  const exdates = proprietes(e)
    .filter((p) => p[0] === "exdate")
    .flatMap((p) =>
      (p.slice(3) as unknown[]).flatMap((v) => {
        try {
          return [lireValeur(p, v)];
        } catch {
          return [];
        }
      }),
    );
  const rrule = premiere(e, "rrule")?.[3];
  return {
    uid,
    debut,
    fin: pFin ? lireValeur(pFin) : undefined,
    dureeMs: pDuree && typeof pDuree[3] === "string" ? ICAL.Duration.fromString(pDuree[3]).toSeconds() * 1000 : undefined,
    rrule: rrule && typeof rrule === "object" ? (rrule as Record<string, unknown>) : undefined,
    exdates,
    recurrenceId: pRec ? lireValeur(pRec) : undefined,
    titre,
  };
}

/** La durée d'un rendez-vous horaire en millisecondes, ou le nombre de jours d'une journée entière. */
function mesurer(b: Brut, c: Contexte): { ms: number; jours: number } {
  const debut = instantValeur(b.debut, c);
  if (b.debut.journee) {
    let jours = 1;
    if (b.fin) jours = Math.round((Date.UTC(b.fin.mur.annee, b.fin.mur.mois - 1, b.fin.mur.jour) - Date.UTC(b.debut.mur.annee, b.debut.mur.mois - 1, b.debut.mur.jour)) / JOUR);
    else if (b.dureeMs !== undefined) jours = Math.round(b.dureeMs / JOUR);
    return { ms: 0, jours: Math.max(1, jours) };
  }
  let ms = 0;
  if (b.fin) ms = instantValeur(b.fin, c).getTime() - debut.getTime();
  else if (b.dureeMs !== undefined) ms = b.dureeMs;
  return { ms: Math.max(0, ms), jours: 0 };
}

function occurrence(mur: Mural, journee: boolean, fuseau: string, taille: { ms: number; jours: number }): { debut: Date; fin: Date } {
  if (journee) {
    const date = dateTexte(mur);
    return { debut: minuitSuisse(date), fin: minuitSuisse(date, taille.jours) };
  }
  const debut = instantDepuisMural(mur, fuseau);
  return { debut, fin: new Date(debut.getTime() + taille.ms) };
}

const dansLaFenetre = (debut: Date, fin: Date, f: FenetreLecture) => (fin.getTime() > debut.getTime() ? fin > f.du && debut < f.au : debut >= f.du && debut < f.au);

/** Toutes les occurrences d'un rendez-vous répété qui touchent la fenêtre, sans celles que le fichier retire ou déplace. */
function developper(b: Brut, f: FenetreLecture, c: Contexte, remplacees: ReadonlySet<string>): { debut: Date; fin: Date }[] {
  const taille = mesurer(b, c);
  const fuseau = fuseauValeur(b.debut, c);
  const exclues = new Set([...b.exdates.map((v) => cle(v, c)), ...remplacees]);
  const reperer = (mur: Mural, journee: boolean) => (journee ? `j:${dateTexte(mur)}` : `t:${instantDepuisMural(mur, fuseau).getTime()}`);
  const sortie: { debut: Date; fin: Date }[] = [];

  if (!b.rrule) {
    const o = occurrence(b.debut.mur, b.debut.journee, fuseau, taille);
    if (!exclues.has(reperer(b.debut.mur, b.debut.journee)) && dansLaFenetre(o.debut, o.fin, f)) sortie.push(o);
    return sortie;
  }

  // La règle se déroule « au mur » du fuseau du début, comme dans l'agenda : 10:00 reste 10:00 après le changement d'heure.
  const fl = (m: Mural, journee: boolean) => ICAL.Time.fromData({ year: m.annee, month: m.mois, day: m.jour, hour: m.heure, minute: m.minute, second: m.seconde, isDate: journee });
  const regle: Record<string, unknown> = { ...b.rrule };
  if (typeof regle.until === "string") {
    const fin = lireValeur(["until", {}, "date-time", regle.until]);
    let mur = fin.mur;
    if (b.debut.journee) mur = { ...mur, heure: 0, minute: 0, seconde: 0 };
    else if (fin.journee) mur = { ...mur, heure: 23, minute: 59, seconde: 59 };
    else if (fin.utc && fuseau !== "UTC") mur = muralDepuis(instantDepuisMural(mur, "UTC"), fuseau);
    regle.until = fl(mur, b.debut.journee);
  }
  const iterateur = ICAL.Recur.fromData(regle as ConstructorParameters<typeof ICAL.Recur>[0]).iterator(fl(b.debut.mur, b.debut.journee));
  for (let i = 0; i < ITERATIONS_MAX; i++) {
    const t = iterateur.next();
    if (!t) break;
    const mur: Mural = { annee: t.year, mois: t.month, jour: t.day, heure: t.hour, minute: t.minute, seconde: t.second };
    const o = occurrence(mur, b.debut.journee, fuseau, taille);
    if (o.debut >= f.au) break;
    if (exclues.has(reperer(mur, b.debut.journee))) continue;
    if (dansLaFenetre(o.debut, o.fin, f)) sortie.push(o);
  }
  return sortie;
}

function composantes(jcal: unknown): Jcal[] {
  if (!Array.isArray(jcal)) return [];
  return jcal[0] === "vcalendar" ? [jcal as Jcal] : (jcal as Jcal[]).filter((x) => x[0] === "vcalendar");
}

/**
 * Les rendez-vous qui occupent l'agenda dans la fenêtre. Écartés : transparents, libres, annulés,
 * ceux qu'EnCave a lui-même publiés (UID en `@encave`, pas de boucle). Un rendez-vous privé n'a pas de titre.
 */
export function lireIcs(texte: string, fenetre: FenetreLecture): ResultatLecture {
  const propre = texte.replace(/^﻿/, "").trimStart();
  if (!/^BEGIN:VCALENDAR/i.test(propre)) return { ok: false, erreur: "pas_un_agenda" };
  let calendriers: Jcal[];
  try {
    calendriers = composantes(ICAL.parse(propre));
  } catch {
    return { ok: false, erreur: "pas_un_agenda" };
  }
  if (!calendriers.length) return { ok: false, erreur: "pas_un_agenda" };

  const lieux = new Map<string, string>();
  const evenements: Jcal[] = [];
  for (const cal of calendriers) {
    for (const sous of (cal[2] ?? []) as Jcal[]) {
      if (sous[0] === "vevent") evenements.push(sous);
      else if (sous[0] === "vtimezone") {
        const tzid = texteDe(sous, "tzid");
        const lieu = texteDe(sous, "x-lic-location");
        if (tzid && lieu) lieux.set(tzid, lieu);
      }
    }
  }
  const c: Contexte = { lieux };

  const lus: Brut[] = [];
  evenements.forEach((e, i) => {
    try {
      if (!ignore(e)) lus.push(lireBrut(e, i));
    } catch {
      // Un rendez-vous mal formé est écarté : les autres comptent.
    }
  });
  // Un rendez-vous déplacé ou annulé remplace une occurrence de sa série : la série la saute.
  // (Un rendez-vous annulé a déjà été écarté ci-dessus, mais sa place reste libre : on repère aussi les annulés.)
  const remplacees = new Map<string, Set<string>>();
  const retenir = (uid: string, v: Valeur) => (remplacees.get(uid) ?? remplacees.set(uid, new Set()).get(uid)!).add(cle(v, c));
  for (const b of lus) if (b.recurrenceId) retenir(b.uid, b.recurrenceId);
  evenements.forEach((e, i) => {
    try {
      if (!ignore(e)) return;
      const rid = premiere(e, "recurrence-id");
      if (rid) retenir((texteDe(e, "uid") ?? `sans-uid-${i}`).trim(), lireValeur(rid));
    } catch {
      /* écarté */
    }
  });

  const vus = new Set<string>();
  const sortie: EvenementExterne[] = [];
  for (const b of lus) {
    if (b.uid.toLowerCase().endsWith("@encave")) continue;
    try {
      const propres = b.recurrenceId ? new Set<string>() : (remplacees.get(b.uid) ?? new Set<string>());
      for (const o of developper(b.recurrenceId ? { ...b, rrule: undefined } : b, fenetre, c, propres)) {
        const k = `${b.uid}|${o.debut.getTime()}`;
        if (vus.has(k)) continue;
        vus.add(k);
        sortie.push({ uid: b.uid, debut: o.debut, fin: o.fin, journeeEntiere: b.debut.journee, titre: b.titre });
      }
    } catch {
      // Une règle illisible écarte ce rendez-vous seulement.
    }
  }
  sortie.sort((a, z) => a.debut.getTime() - z.debut.getTime());
  const tronque = sortie.length > EVENEMENTS_MAX;
  return { ok: true, evenements: tronque ? sortie.slice(0, EVENEMENTS_MAX) : sortie, tronque };
}
