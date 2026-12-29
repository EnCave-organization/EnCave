/**
 * E3.1 — Les rendez-vous d'un événement : ses prochaines dates avec leurs heures, celle que prend un toucher,
 * et la suivante qui a assez de places. Tout se calcule dans le navigateur, à partir du calendrier déjà reçu.
 */
import { ajouterJours, type DateLocale, type HeureLocale } from "@/domaine/calendrier/heure";
import { creneauxDuJour, estAVenir, heuresDuJour, type Contexte, type Creneau, type Disponibilites, type OffreCalendrier } from "@/domaine/calendrier/regles";
import { heureRetenue, refusDuCreneau } from "./regles";

type CreneauRendezVous = Pick<Creneau, "heure" | "etat" | "restantes">;
export type RendezVous = { date: DateLocale; creneaux: CreneauRendezVous[] };
export type Choix = { date: DateLocale; heure: HeureLocale };

/** Un jour où l'événement a des heures, même fermé, bloqué, pris ailleurs ou passé ; sinon rien. */
export function rendezVousDuJour(offre: OffreCalendrier, date: DateLocale, offres: OffreCalendrier[], dispo: Disponibilites, ctx: Contexte): { date: DateLocale; creneaux: Creneau[] } | undefined {
  // Un événement à date unique parcourt deux ans : on ne calcule les places que des jours où il a lieu.
  if (!heuresDuJour(offre, date, dispo).length) return undefined;
  return { date, creneaux: creneauxDuJour(offre, date, offres, dispo, ctx).filter((c) => !c.horsGrille) };
}

/** Les `combien` prochains jours où la cave peut encore prendre quelqu'un : ni fermés, ni bloqués, ni pris ailleurs, ni passés, avec les heures de la grille. */
export function rendezVousDe(offre: OffreCalendrier, offres: OffreCalendrier[], dispo: Disponibilites, ctx: Contexte, depuis: DateLocale, fin: DateLocale, combien: number): RendezVous[] {
  const liste: RendezVous[] = [];
  for (let date = depuis; date <= fin && liste.length < combien; date = ajouterJours(date, 1)) {
    const r = rendezVousDuJour(offre, date, offres, dispo, ctx);
    if (r?.creneaux.some(estAVenir)) liste.push(r);
  }
  return liste;
}

/** Combien de dates la saisie propose d'un toucher. */
export const DATES_MONTREES = 7;

/** Tant que la cave n'a pas saisi le nombre d'adultes, il suit l'événement. */
export const adultesProposes = (o: { personnesMin: number; personnesMax: number }) => Math.min(o.personnesMax, Math.max(2, o.personnesMin));

const aAssez = (n: number) => (c: CreneauRendezVous) => !refusDuCreneau(c.etat) && c.restantes >= n;

/**
 * Le rendez-vous que prend un toucher sur un événement : le jour que la cave a choisi s'il y a lieu ce jour-là (même heure, sinon
 * la première qui a assez de places) ; sinon la première date qui a assez de places ; sinon la première.
 * `libre` : la cave a tapé cette heure, rien ne la déplace.
 */
export function rendezVousPour(liste: RendezVous[], { jour, heure, libre }: { jour: DateLocale; heure: HeureLocale; libre: boolean }, n: number): Choix | undefined {
  const date = jour || liste[0]?.date;
  if (libre && date) return { date, heure };
  const r = liste.find((x) => x.date === jour) ?? liste.find((x) => x.creneaux.some(aAssez(n))) ?? liste[0];
  return r && { date: r.date, heure: heureRetenue(r.creneaux, r.date === jour ? heure : "", n) };
}

/** Le premier rendez-vous de la liste, après celui-ci, qui a assez de places. */
export function suivantAvecPlaces(liste: RendezVous[], { date, heure }: Choix, n: number): Choix | undefined {
  for (const r of liste) {
    const c = r.date < date ? undefined : r.creneaux.find((x) => (r.date > date || x.heure > heure) && aAssez(n)(x));
    if (c) return { date: r.date, heure: c.heure };
  }
}
