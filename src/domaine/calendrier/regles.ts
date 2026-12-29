/**
 * Règles du calendrier (E2), sans base ni écran. Les créneaux ne sont pas stockés :
 * ils se calculent à partir des horaires réguliers, des dates ponctuelles, des fermetures
 * et des blocages (plan : docs/produit/plans/e2-calendrier.md).
 */
import { etatOffre, type EtatOffre, type Offre } from "@/domaine/offres/regles";
import type { EvenementExterne } from "@/domaine/agendas/choix";
import type { ModeDisponibilite } from "./choix";
import {
  ajouterJours,
  dateLocale,
  estDateLocale,
  estHeureLocale,
  instantDepuis,
  jourDeSemaine,
  type DateLocale,
  type HeureLocale,
} from "./heure";

export { modeDisponibiliteParDefaut, type ModeDisponibilite } from "./choix";

/** 1 = lundi … 7 = dimanche, dans l'ordre de la semaine suisse. */
export const JOURS_SEMAINE: readonly { jour: number; nom: string; court: string }[] = [
  { jour: 1, nom: "Lundi", court: "Lun" },
  { jour: 2, nom: "Mardi", court: "Mar" },
  { jour: 3, nom: "Mercredi", court: "Mer" },
  { jour: 4, nom: "Jeudi", court: "Jeu" },
  { jour: 5, nom: "Vendredi", court: "Ven" },
  { jour: 6, nom: "Samedi", court: "Sam" },
  { jour: 7, nom: "Dimanche", court: "Dim" },
];

type JourEtHeure = { jour: number; heure: string };

/** « samedi 10:00, dimanche 15:00 », dans l'ordre de la semaine. */
export function horairesEnClair(horaires: readonly JourEtHeure[]): string {
  return [...horaires]
    .sort((a, b) => a.jour - b.jour || a.heure.localeCompare(b.heure))
    .map((h) => `${JOURS_SEMAINE.find((j) => j.jour === h.jour)?.nom.toLowerCase()} ${h.heure}`)
    .join(", ");
}

/** Vrai si chaque jour a les mêmes heures : seule forme qu'un écran « jours × heures » sait montrer sans rien inventer. */
export function memesHeuresChaqueJour(horaires: readonly JourEtHeure[]): boolean {
  return horaires.length === new Set(horaires.map((h) => h.jour)).size * new Set(horaires.map((h) => h.heure)).size;
}

export type OffreCalendrier = Pick<Offre, "statut" | "archiveeLe" | "personnesMax" | "dureeMinutes" | "delaiMinHeures"> & {
  id: string;
  modeDisponibilite: ModeDisponibilite;
};

export type Horaire = { offreId: string; jour: number; heure: HeureLocale };
export type DateOffre = { offreId: string; date: DateLocale; heure: HeureLocale };
export type Fermeture = { id: string; du: DateLocale; au: DateLocale; motif: string };
export type Blocage = { offreId: string; date: DateLocale; heure: HeureLocale; motif: string };
/** Une réservation qui prend des places (E3). D'ici là, la liste est vide. */
export type ReservationPlaces = { offreId: string; date: DateLocale; heure: HeureLocale; personnes: number };

export type Disponibilites = {
  horaires: Horaire[];
  dates: DateOffre[];
  fermetures: Fermeture[];
  blocages: Blocage[];
  /** Paires d'offres qui ne peuvent pas avoir lieu en même temps (règle E2, rang 1). */
  incompatibles: [string, string][];
  reservations: ReservationPlaces[];
  /** E2.6 — Les rendez-vous lus dans les agendas reliés (Outlook, Google) de la cave. */
  externes: EvenementExterne[];
};

export const DISPONIBILITES_VIDES: Disponibilites = {
  horaires: [],
  dates: [],
  fermetures: [],
  blocages: [],
  incompatibles: [],
  reservations: [],
  externes: [],
};

export type Contexte = {
  maintenant: Date;
  /** Durée retenue pour une offre à durée variable : le réglage de la cave (`offreDureeMinutesDefaut`). */
  dureeParDefautMinutes: number | null;
};

/**
 * - `ferme` : une fermeture de la cave couvre ce jour (elle l'emporte sur tout) ;
 * - `bloque` : bloqué à la main (E2.7) ;
 * - `passe` : déjà commencé ;
 * - `externe` : un rendez-vous d'un agenda relié (Outlook, Google) occupe la cave à cette heure (E2.6) ;
 * - `complet` : plus aucune place ;
 * - `occupe` : une offre incompatible est réservée à une heure qui chevauche ;
 * - `trop_proche` : plus proche que le délai minimum de l'offre (E1.9) ;
 * - `ouvert` : réservable.
 */
export type EtatCreneau = "ouvert" | "complet" | "bloque" | "ferme" | "occupe" | "trop_proche" | "passe" | "externe";

export type Creneau = {
  offreId: string;
  date: DateLocale;
  heure: HeureLocale;
  debut: Date;
  capacite: number;
  prises: number;
  restantes: number;
  etat: EtatCreneau;
  /** Motif de la fermeture ou du blocage. */
  motif?: string;
  /** Créneau qui n'existe que par ses réservations (horaire retiré, heure libre, offre sur demande) : visible dans l'agenda, jamais proposé en ligne. */
  horsGrille?: boolean;
};

const HEURE_MS = 3_600_000;
const MINUTE_MS = 60_000;

export function fermetureDu(date: DateLocale, fermetures: Fermeture[]): Fermeture | undefined {
  return fermetures.find((f) => f.du <= date && date <= f.au);
}

/** Les heures d'une offre un jour donné, selon son mode. Une heure qui n'existe pas ce jour-là est écartée. */
export function heuresDuJour(offre: Pick<OffreCalendrier, "id" | "modeDisponibilite">, date: DateLocale, d: Pick<Disponibilites, "horaires" | "dates">): HeureLocale[] {
  let heures: HeureLocale[] = [];
  if (offre.modeDisponibilite === "reguliers") {
    const jour = jourDeSemaine(date);
    heures = d.horaires.filter((h) => h.offreId === offre.id && h.jour === jour).map((h) => h.heure);
  } else if (offre.modeDisponibilite === "dates") {
    heures = d.dates.filter((x) => x.offreId === offre.id && x.date === date).map((x) => x.heure);
  }
  return [...new Set(heures)].filter((h) => instantDepuis(date, h)).sort();
}

function duree(offre: Pick<OffreCalendrier, "dureeMinutes">, ctx: Contexte): number {
  return offre.dureeMinutes ?? ctx.dureeParDefautMinutes ?? 0;
}

/** Deux plages se chevauchent ; la fin est exclue. Une durée nulle occupe son heure de début. */
export function chevauche(debutA: Date, dureeA: number, debutB: Date, dureeB: number): boolean {
  const a = debutA.getTime();
  const b = debutB.getTime();
  if (a === b) return true;
  return a < b + dureeB * MINUTE_MS && b < a + dureeA * MINUTE_MS;
}

/**
 * Les places prises, rangées par créneau une seule fois par liste de réservations :
 * la liste des offres calcule des milliers de créneaux (horizon de la cave), sans reparcourir la liste à chaque fois.
 */
type Index = { parCreneau: Map<string, number>; parJour: Map<string, ReservationPlaces[]> };
const indexReservations = new WeakMap<ReservationPlaces[], Index>();
const cleCreneau = (offreId: string, date: DateLocale, heure: HeureLocale) => `${offreId}|${date}|${heure}`;
const cleJour = (offreId: string, date: DateLocale) => `${offreId}|${date}`;

function index(r: ReservationPlaces[]): Index {
  let m = indexReservations.get(r);
  if (!m) {
    m = { parCreneau: new Map(), parJour: new Map() };
    for (const x of r) {
      const k = cleCreneau(x.offreId, x.date, x.heure);
      m.parCreneau.set(k, (m.parCreneau.get(k) ?? 0) + x.personnes);
      const j = cleJour(x.offreId, x.date);
      const l = m.parJour.get(j);
      if (l) l.push(x);
      else m.parJour.set(j, [x]);
    }
    indexReservations.set(r, m);
  }
  return m;
}

function placesPrises(offreId: string, date: DateLocale, heure: HeureLocale, r: ReservationPlaces[]): number {
  return r.length ? (index(r).parCreneau.get(cleCreneau(offreId, date, heure)) ?? 0) : 0;
}

/** Les réservations d'une offre un jour donné. */
function reservationsDuJour(offreId: string, date: DateLocale, r: ReservationPlaces[]): ReservationPlaces[] {
  return r.length ? (index(r).parJour.get(cleJour(offreId, date)) ?? []) : [];
}

/** Les heures où l'offre a des réservations ce jour-là, même sans horaire (E3). */
function heuresReservees(offreId: string, date: DateLocale, r: ReservationPlaces[]): HeureLocale[] {
  return reservationsDuJour(offreId, date, r)
    .filter((x) => x.personnes > 0)
    .map((x) => x.heure);
}

/**
 * E2.6 — Les rendez-vous externes, rangés par jour suisse (tous les jours qu'ils touchent), une seule fois par liste :
 * un créneau ne regarde que les rendez-vous de son jour et du lendemain.
 */
const JOURS_INDEXES_MAX = 800;
const indexExternes = new WeakMap<EvenementExterne[], Map<DateLocale, EvenementExterne[]>>();

function externesParJour(liste: EvenementExterne[]): Map<DateLocale, EvenementExterne[]> {
  let m = indexExternes.get(liste);
  if (!m) {
    m = new Map();
    for (const e of liste) {
      const premier = dateLocale(e.debut);
      const dernier = e.fin > e.debut ? dateLocale(new Date(e.fin.getTime() - 1)) : premier;
      let n = 0;
      for (let j = premier; j <= dernier && n < JOURS_INDEXES_MAX; j = ajouterJours(j, 1), n++) {
        const l = m.get(j);
        if (l) l.push(e);
        else m.set(j, [e]);
      }
    }
    indexExternes.set(liste, m);
  }
  return m;
}

/** E2.6 — Les rendez-vous externes du jour (même regroupés que `externesParJour`), pour l'agenda. */
export function externesDuJour(liste: EvenementExterne[], date: DateLocale): EvenementExterne[] {
  return liste.length ? (externesParJour(liste).get(date) ?? []) : [];
}

/** Les rendez-vous externes qui chevauchent une plage (début, durée en minutes). */
function externesQuiChevauchent(date: DateLocale, debut: Date, dureeMinutes: number, d: Pick<Disponibilites, "externes">): EvenementExterne[] {
  if (!d.externes.length) return [];
  const index = externesParJour(d.externes);
  const candidats = [...(index.get(date) ?? []), ...(index.get(ajouterJours(date, 1)) ?? [])];
  return candidats.filter((e) => chevauche(debut, dureeMinutes, e.debut, (e.fin.getTime() - e.debut.getTime()) / MINUTE_MS));
}

function estExterne(date: DateLocale, debut: Date, dureeMinutes: number, d: Disponibilites): boolean {
  return externesQuiChevauchent(date, debut, dureeMinutes, d).length > 0;
}

/** E2.6 — Les rendez-vous des agendas reliés qui occupent ce créneau, pour dire à la cave lesquels déplacer. */
export function externesDuCreneau(c: Pick<Creneau, "date" | "debut">, offre: Pick<OffreCalendrier, "dureeMinutes">, d: Pick<Disponibilites, "externes">, ctx: Contexte): EvenementExterne[] {
  return externesQuiChevauchent(c.date, c.debut, duree(offre, ctx), d);
}

/** Les offres incompatibles avec celle-ci (la paire vaut dans les deux sens). */
export function incompatiblesDe(offreId: string, paires: [string, string][]): string[] {
  return paires.flatMap(([a, b]) => (a === offreId ? [b] : b === offreId ? [a] : []));
}

function estOccupee(offre: OffreCalendrier, date: DateLocale, debut: Date, offres: OffreCalendrier[], d: Disponibilites, ctx: Contexte): boolean {
  const autres = incompatiblesDe(offre.id, d.incompatibles);
  if (!autres.length || !d.reservations.length) return false;
  // Une offre de la veille peut déborder sur ce jour (soirée) : on regarde la veille et le jour même.
  const candidates = autres.flatMap((id) => [...reservationsDuJour(id, ajouterJours(date, -1), d.reservations), ...reservationsDuJour(id, date, d.reservations)]);
  return candidates.some((r) => {
    if (r.personnes <= 0) return false;
    const autre = offres.find((o) => o.id === r.offreId);
    const debutAutre = instantDepuis(r.date, r.heure);
    if (!autre || !debutAutre) return false;
    return chevauche(debut, duree(offre, ctx), debutAutre, duree(autre, ctx));
  });
}

/** Un créneau et son état, à une heure qui existe ce jour-là. `grille` : les heures de l'offre ce jour-là. */
function creneauDe(
  offre: OffreCalendrier,
  date: DateLocale,
  heure: HeureLocale,
  grille: HeureLocale[],
  offres: OffreCalendrier[],
  d: Disponibilites,
  ctx: Contexte,
): Creneau {
  const debut = instantDepuis(date, heure)!;
  const capacite = offre.personnesMax;
  const prises = placesPrises(offre.id, date, heure, d.reservations);
  const fermeture = fermetureDu(date, d.fermetures);
  const blocage = d.blocages.find((b) => b.offreId === offre.id && b.date === date && b.heure === heure);
  let etat: EtatCreneau = "ouvert";
  let motif: string | undefined;
  if (fermeture) [etat, motif] = ["ferme", fermeture.motif];
  else if (blocage) [etat, motif] = ["bloque", blocage.motif];
  else if (debut <= ctx.maintenant) etat = "passe";
  // E2.6 — Une offre sur demande n'est jamais bloquée : la cave valide la date elle-même.
  else if (offre.modeDisponibilite !== "sur_demande" && estExterne(date, debut, duree(offre, ctx), d)) etat = "externe";
  else if (prises >= capacite) etat = "complet";
  else if (estOccupee(offre, date, debut, offres, d, ctx)) etat = "occupe";
  else if (debut.getTime() - ctx.maintenant.getTime() < offre.delaiMinHeures * HEURE_MS) etat = "trop_proche";
  const c: Creneau = { offreId: offre.id, date, heure, debut, capacite, prises, restantes: Math.max(0, capacite - prises), etat, motif };
  if (!grille.includes(heure)) c.horsGrille = true;
  return c;
}

/**
 * E3 — Le créneau d'une offre à n'importe quelle heure, avec les règles ordinaires : la cave note une visite à 14:30
 * quand l'offre se réserve à 10:00 et 15:00. Hors de la grille, il est marqué `horsGrille` (jamais proposé en ligne).
 * `undefined` : heure mal formée, ou qui n'existe pas ce jour-là (changement d'heure).
 */
export function creneauAHeure(
  offre: OffreCalendrier,
  date: DateLocale,
  heure: string,
  offres: OffreCalendrier[],
  d: Disponibilites,
  ctx: Contexte,
): Creneau | undefined {
  if (!estHeureLocale(heure) || !instantDepuis(date, heure)) return undefined;
  return creneauDe(offre, date, heure, heuresDuJour(offre, date, d), offres, d, ctx);
}

/** E3 — Les créneaux ouverts en ligne qui chevauchent une visite notée à une heure hors de la grille. */
export function creneauxOuvertsPendant(
  creneaux: Pick<Creneau, "heure" | "etat">[],
  offre: Pick<OffreCalendrier, "dureeMinutes">,
  date: DateLocale,
  heure: string,
  ctx: Contexte,
): HeureLocale[] {
  const debut = estHeureLocale(heure) && !creneaux.some((c) => c.heure === heure) ? instantDepuis(date, heure) : null;
  if (!debut) return [];
  const minutes = duree(offre, ctx);
  return creneaux.filter((c) => c.etat === "ouvert" && chevauche(debut, minutes, instantDepuis(date, c.heure)!, minutes)).map((c) => c.heure);
}

/**
 * E3 — Les autres visites de la même offre, ce jour-là, qu'une visite à cette heure chevauche. Les places se comptent à
 * l'heure exacte : sans cette ligne, rien ne le dit. À la même heure, seule la grille montre les places restantes : hors d'elle, on le dit aussi. Deux heures de la grille sont hors sujet : la cave les a voulues ainsi.
 */
export function visitesPendant(
  offre: Pick<OffreCalendrier, "id" | "modeDisponibilite" | "dureeMinutes">,
  date: DateLocale,
  heure: string,
  d: Pick<Disponibilites, "horaires" | "dates" | "reservations">,
  ctx: Contexte,
): HeureLocale[] {
  const debut = estHeureLocale(heure) ? instantDepuis(date, heure) : null;
  if (!debut) return [];
  const grille = heuresDuJour(offre, date, d);
  const minutes = duree(offre, ctx);
  return [...new Set(heuresReservees(offre.id, date, d.reservations))]
    .filter((h) => {
      if (h === heure) return !grille.includes(heure);
      if (grille.includes(h) && grille.includes(heure)) return false;
      const autre = instantDepuis(date, h);
      return !!autre && chevauche(debut, minutes, autre, minutes);
    })
    .sort();
}

/** Les créneaux d'une offre un jour donné, avec leur état. */
export function creneauxDuJour(
  offre: OffreCalendrier,
  date: DateLocale,
  offres: OffreCalendrier[],
  d: Disponibilites,
  ctx: Contexte,
): Creneau[] {
  const grille = heuresDuJour(offre, date, d);
  const enPlus = heuresReservees(offre.id, date, d.reservations).filter((h) => !grille.includes(h) && instantDepuis(date, h));
  const heures = enPlus.length ? [...new Set([...grille, ...enPlus])].sort() : grille;
  return heures.map((heure) => creneauDe(offre, date, heure, grille, offres, d, ctx));
}

/** Les créneaux de plusieurs offres sur une plage de dates (bornes incluses), triés par début. */
export function creneauxSurPlage(
  offres: OffreCalendrier[],
  du: DateLocale,
  au: DateLocale,
  d: Disponibilites,
  ctx: Contexte,
): Creneau[] {
  const out: Creneau[] = [];
  for (let date = du; date <= au; date = ajouterJours(date, 1)) {
    for (const o of offres) out.push(...creneauxDuJour(o, date, offres, d, ctx));
  }
  return out.sort((a, b) => a.debut.getTime() - b.debut.getTime());
}

/** Un créneau « à venir » existe pour le visiteur : ni passé, ni fermé, ni bloqué, ni occupé ailleurs, et dans la grille de l'offre. */
export function estAVenir(c: Creneau): boolean {
  return c.etat !== "passe" && c.etat !== "ferme" && c.etat !== "bloque" && c.etat !== "externe" && !c.horsGrille;
}

/** Les créneaux à venir d'une offre, d'aujourd'hui jusqu'à l'horizon de la cave (en jours, bornes incluses). */
export function creneauxAVenir(
  offre: OffreCalendrier,
  offres: OffreCalendrier[],
  d: Disponibilites,
  ctx: Contexte,
  aujourdhui: DateLocale,
  horizonJours: number,
): Creneau[] {
  return creneauxSurPlage([offre], aujourdhui, ajouterJours(aujourdhui, horizonJours), d, ctx).filter(estAVenir);
}

/**
 * Règle E1 complétée par E2 : réservable si publiée et au moins un créneau à venir.
 * Une offre « sur demande » n'a pas de créneau fixe : publiée, elle est réservable.
 */
export function etatOffreCalendrier(offre: Pick<OffreCalendrier, "statut" | "archiveeLe" | "modeDisponibilite">, nbCreneauxAVenir: number): EtatOffre {
  return etatOffre(offre, offre.modeDisponibilite === "sur_demande" ? 1 : nbCreneauxAVenir);
}

/* ---------- Saisie ---------- */

export const MESSAGES_CALENDRIER = {
  heure: "Indique une heure, par exemple 10:00.",
  date: "Indique une date valide.",
  datePassee: "Cette date est déjà passée.",
  heureInexistante: "Cette heure n'existe pas ce jour-là (changement d'heure).",
  jour: "Choisis un jour de la semaine.",
  motif: "Indique le motif, par exemple « vendanges ».",
  plage: "La date de fin est avant la date de début.",
  soiMeme: "Une offre ne peut pas être incompatible avec elle-même.",
  pasDeCreneau: "Cette offre n'a pas de créneau à cette heure.",
  creneauPasse: "Ce créneau est déjà passé.",
  mode: "Choisis comment l'offre se réserve.",
  fermetureInconnue: "Cette fermeture n'existe plus.",
  dejaCetteDate: "Cette offre a déjà un créneau ce jour-là à la même heure.",
  dateReservee: "Des visiteurs ont réservé cette date : déplace-la ou annule leurs réservations d'abord.",
} as const;
export type CleMessageCalendrier = keyof typeof MESSAGES_CALENDRIER;

/** La clé d'un message de refus, pour le passer dans une adresse sans y mettre de texte libre. */
export function cleDuMessage(message: string): CleMessageCalendrier | undefined {
  return (Object.keys(MESSAGES_CALENDRIER) as CleMessageCalendrier[]).find((k) => MESSAGES_CALENDRIER[k] === message);
}

/** Ce que la liste des offres et l'agenda montrent d'une offre : son état, son prochain créneau, combien sont à venir. */
export type ResumeCalendrier = { etat: EtatOffre; prochain?: Creneau; nbAVenir: number };

export function resumerCalendrier(
  offres: (OffreCalendrier & Pick<Offre, "statut" | "archiveeLe">)[],
  d: Disponibilites,
  ctx: Contexte,
  aujourdhui: DateLocale,
  horizonJours: number,
): Map<string, ResumeCalendrier> {
  return new Map(
    offres.map((o) => {
      const aVenir = creneauxAVenir(o, offres, d, ctx, aujourdhui, horizonJours);
      return [o.id, { etat: etatOffreCalendrier(o, aVenir.length), prochain: aVenir[0], nbAVenir: aVenir.length }];
    }),
  );
}

export function verifierHoraire(jour: number, heure: string): string | null {
  if (!Number.isInteger(jour) || jour < 1 || jour > 7) return MESSAGES_CALENDRIER.jour;
  if (!estHeureLocale(heure)) return MESSAGES_CALENDRIER.heure;
  return null;
}

/** E2.2 — Une date ponctuelle : valide, existante, à venir. */
export function verifierDateOffre(date: string, heure: string, maintenant: Date): string | null {
  if (!estDateLocale(date)) return MESSAGES_CALENDRIER.date;
  if (!estHeureLocale(heure)) return MESSAGES_CALENDRIER.heure;
  const debut = instantDepuis(date, heure);
  if (!debut) return MESSAGES_CALENDRIER.heureInexistante;
  if (debut <= maintenant) return MESSAGES_CALENDRIER.datePassee;
  return null;
}

/** E2.4 — Le message après une fermeture : les réservations déjà prises ces jours-là restent, la cave le sait tout de suite. */
export function messageFermeture(reservations: number): string {
  if (reservations <= 0) return "Fermeture ajoutée. Aucune réservation ces jours-là.";
  const une = reservations === 1;
  return `Fermeture ajoutée. Attention : ${une ? "1 réservation tombe" : `${reservations} réservations tombent`} dans ces jours. ${une ? "Elle n'est pas annulée" : "Elles ne sont pas annulées"} : préviens ${une ? "le visiteur" : "les visiteurs"} ou ${une ? "déplace-la" : "déplace-les"}.`;
}

/** E2.4 — Une fermeture : un motif et une plage dans l'ordre (un seul jour possible). */
export function verifierFermeture(f: { du: string; au: string; motif: string }): string | null {
  if (!f.motif.trim()) return MESSAGES_CALENDRIER.motif;
  if (!estDateLocale(f.du) || !estDateLocale(f.au)) return MESSAGES_CALENDRIER.date;
  if (f.au < f.du) return MESSAGES_CALENDRIER.plage;
  return null;
}

/**
 * 5.6 — Les jours que la saisie propose d'un toucher : les `combien` prochains jours où la cave peut encore prendre
 * quelqu'un (ni fermé, ni bloqué, ni passé), de `depuis` à `fin` inclus. `suite` : le jour d'où repartir pour voir
 * les suivants (`null` s'il n'y en a plus avant `fin`). Avant, la liste s'arrêtait à la première semaine et la cave
 * ne voyait pas comment réserver trois mois plus loin.
 */
export function joursOuverts(
  offre: OffreCalendrier,
  offres: OffreCalendrier[],
  d: Disponibilites,
  ctx: Contexte,
  depuis: DateLocale,
  fin: DateLocale,
  combien: number,
): { jours: DateLocale[]; suite: DateLocale | null } {
  const jours: DateLocale[] = [];
  for (let jour = depuis; jour <= fin; jour = ajouterJours(jour, 1)) {
    // Un jour pris dans Outlook ou Google se ferme comme un jour bloqué : sinon la saisie le propose puis le refuse (audit n° 14).
    if (!creneauxDuJour(offre, jour, offres, d, ctx).some((c) => c.etat !== "ferme" && c.etat !== "bloque" && c.etat !== "externe" && c.etat !== "passe" && !c.horsGrille)) continue;
    if (jours.length === combien) return { jours, suite: jour };
    jours.push(jour);
  }
  return { jours, suite: null };
}

/**
 * E2.4 — Les champs d'une fermeture : « au » commence au jour choisi dans « du » (retour 4.3 de Sam),
 * sinon le sélecteur s'ouvrait sur un mois avant la date de début. Un « au » trop tôt suit le début.
 */
export function bornesFermeture(du: string, au: string, aujourdhui: DateLocale): { minAu: DateLocale; au: string } {
  if (!estDateLocale(du)) return { minAu: aujourdhui, au };
  const minAu = du < aujourdhui ? aujourdhui : du;
  return { minAu, au: !au || au < minAu ? minAu : au };
}

/** Une paire s'enregistre dans un seul ordre (la plus petite d'abord). */
export function paireOrdonnee(a: string, b: string): [string, string] {
  if (a === b) throw new Error(MESSAGES_CALENDRIER.soiMeme);
  return a < b ? [a, b] : [b, a];
}
