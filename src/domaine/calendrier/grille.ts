/**
 * Le calendrier de dates du back-office (retour 5.1 de Sam, 5.12.2026) : la logique d'un mois, sans écran.
 * Le composant `SelecteurDate` ne fait que dessiner ce que cette grille décrit.
 * Les semaines commencent le lundi ; un jour est « actif » s'il peut être choisi.
 */
import { ajouterJours, ajouterMois, jourDeSemaine, lundiDe, type DateLocale } from "./heure";

/** « 2026-12 » : un mois, sans jour. */
export type MoisLocal = string;

export type JourGrille = {
  date: DateLocale;
  /** Le numéro du jour dans le mois (1 à 31). */
  numero: number;
  /** Faux pour les jours de la semaine entamée ou finie dans le mois d'à côté. */
  dansMois: boolean;
  aujourdhui: boolean;
  weekend: boolean;
  choisi: boolean;
  /** Peut être choisi : dans les bornes, et ouvert quand une liste de jours ouverts est donnée (sauf `sansCreneau`). */
  actif: boolean;
  /** Le point discret : ce jour a des créneaux (seulement quand on connaît les jours ouverts). */
  point: boolean;
};

export type OptionsGrille = {
  aujourdhui: DateLocale;
  min?: DateLocale;
  max?: DateLocale;
  /** Les jours où l'offre a des créneaux : les autres sont grisés et désactivés. */
  ouverts?: readonly DateLocale[];
  /** Un jour sans créneau se choisit aussi : la cave y note une heure libre (E3). Le point reste aux jours ouverts. */
  sansCreneau?: boolean;
  choisi?: DateLocale;
};

export const moisDe = (date: DateLocale): MoisLocal => date.slice(0, 7);

/** Les jours du mois, complétés jusqu'à des semaines entières (lundi à dimanche). */
export function grilleDuMois(mois: MoisLocal, o: OptionsGrille): JourGrille[] {
  const premier = `${mois}-01`;
  const dernier = ajouterJours(ajouterMois(premier, 1), -1);
  const debut = lundiDe(premier);
  const fin = ajouterJours(dernier, 7 - jourDeSemaine(dernier));
  const ouverts = o.ouverts ? new Set(o.ouverts) : null;
  const jours: JourGrille[] = [];
  for (let d = debut; d <= fin; d = ajouterJours(d, 1)) {
    const dansLesBornes = (!o.min || d >= o.min) && (!o.max || d <= o.max);
    const ouvert = dansLesBornes && !!ouverts?.has(d);
    jours.push({
      date: d,
      numero: Number(d.slice(8, 10)),
      dansMois: moisDe(d) === mois,
      aujourdhui: d === o.aujourdhui,
      weekend: jourDeSemaine(d) >= 6,
      choisi: d === o.choisi,
      actif: dansLesBornes && (!ouverts || ouvert || !!o.sansCreneau),
      point: ouvert,
    });
  }
  return jours;
}

/** Les mois voisins qu'on peut ouvrir avec les flèches : « null » quand les bornes l'interdisent. */
export function moisAccessibles(mois: MoisLocal, b: { min?: DateLocale; max?: DateLocale }): { precedent: MoisLocal | null; suivant: MoisLocal | null } {
  const precedent = moisDe(ajouterMois(`${mois}-01`, -1));
  const suivant = moisDe(ajouterMois(`${mois}-01`, 1));
  return {
    precedent: b.min && precedent < moisDe(b.min) ? null : precedent,
    suivant: b.max && suivant > moisDe(b.max) ? null : suivant,
  };
}
