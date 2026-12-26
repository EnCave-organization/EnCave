import { adresseDeTest, normaliserEmail } from "@/domaine/connexion/regles";

/** Boîte interne commune aux inscriptions et au bilan du soir. */
export function adresseAlertes() {
  return process.env.ENCAVE_EMAIL_ALERTES?.trim();
}

/**
 * Qui peut valider une cave : seulement la personne connectée avec la boîte des alertes d'EnCave.
 * Sans adresse posée, personne. Jamais une adresse d'essai : son code peut s'afficher à l'écran.
 */
export function peutValiderCaves(email: string | null | undefined): boolean {
  const boite = normaliserEmail(adresseAlertes() ?? "");
  return !!boite && !!email && !adresseDeTest(boite) && normaliserEmail(email) === boite;
}
