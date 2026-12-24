/** Une option de visite se réserve au plus une fois par personne. */
export function quantiteOption(quantite: number, personnes: number): number {
  return Number.isInteger(quantite) ? Math.min(Math.max(0, quantite), personnes) : 0;
}
