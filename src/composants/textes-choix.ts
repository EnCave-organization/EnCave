/** Les mots du choix d'une date et d'une heure : en français pour la cave, dans la langue du visiteur sur la page de réservation. */
export type TextesChoix = {
  locale: string;
  fermer: string;
  moisPrecedent: string;
  moisSuivant: string;
  choisirDate: string;
  choisirHeure: string;
  aujourdhui: string;
  indisponible: string;
  heures: string;
  minutes: string;
  /** Le champ où l'heure se tape. */
  taper: string;
  /** « Choisir {heure} » */
  valider: string;
};
