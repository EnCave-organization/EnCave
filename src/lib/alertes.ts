/** Boîte interne commune aux inscriptions et au bilan du soir. */
export function adresseAlertes() {
  return process.env.ENCAVE_EMAIL_ALERTES?.trim();
}
