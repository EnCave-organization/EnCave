const SEMAINES_PAR_MOIS = 52 / 12;

/** Le temps de bureau d'un mois, arrondi à la demi-heure et écrit « 8 h 30 ». */
export function tempsParMois(messages: number, minutesParReponse: number, autresMinutes: number): string {
  const demiHeures = Math.round(((messages * minutesParReponse + autresMinutes) * SEMAINES_PAR_MOIS) / 30);
  return `${Math.floor(demiHeures / 2)}\u00a0h${demiHeures % 2 ? "\u00a030" : ""}`;
}
