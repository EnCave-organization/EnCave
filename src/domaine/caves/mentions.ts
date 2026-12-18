/**
 * Les mentions légales d'une cave, montrées sur sa page de réservation (`/r/<cave>/conditions`).
 * TWINT les exige avant de s'ouvrir pour la cave (docs.stripe.com/payments/twint, « Account eligibility ») :
 * nom légal, forme juridique, adresse complète (rue, numéro, NPA, localité), conditions, un e-mail ou un téléphone,
 * et des prix en CHF (toujours le cas dans EnCave).
 */
export const FORMES_JURIDIQUES = ["raison_individuelle", "societe_simple", "sarl", "sa", "cooperative", "association"] as const;
export type FormeJuridique = (typeof FORMES_JURIDIQUES)[number];

export const LIBELLES_FORME: Record<FormeJuridique, string> = {
  raison_individuelle: "Raison individuelle",
  societe_simple: "Société simple",
  sarl: "Sàrl",
  sa: "SA",
  cooperative: "Société coopérative",
  association: "Association",
};

export const estFormeJuridique = (v: unknown): v is FormeJuridique => FORMES_JURIDIQUES.includes(v as FormeJuridique);

/** Les limites de saisie. */
export const MENTIONS_MAX = { raisonSociale: 160, adresse: 300, conditions: 4000 } as const;

export type Mentions = {
  raisonSociale: string;
  formeJuridique: string;
  adresse: string;
  email: string | null;
  telephone: string | null;
};

/** Une adresse suisse complète : une rue avec son numéro, puis un NPA à 4 chiffres et la localité. */
export function adresseComplete(adresse: string): boolean {
  const a = adresse.trim();
  return /[A-Za-zÀ-ÿ].*\d/.test(a) && /\b\d{4}\s+[A-Za-zÀ-ÿ]/.test(a);
}

export type ManqueTwint = "raison_sociale" | "forme" | "adresse" | "contact";

export const LIBELLES_MANQUE: Record<ManqueTwint, string> = {
  raison_sociale: "Le nom légal de la cave (pour une raison individuelle : ton prénom et ton nom)",
  forme: "La forme juridique",
  adresse: "L'adresse complète : rue, numéro, NPA et localité",
  contact: "Un e-mail ou un téléphone de contact (Réglages, Messages)",
};

/** Ce qui manque encore sur la page de la cave pour que Stripe puisse valider TWINT. Vide : tout y est. */
export function manquesTwint(m: Mentions): ManqueTwint[] {
  const out: ManqueTwint[] = [];
  if (!m.raisonSociale.trim()) out.push("raison_sociale");
  if (!estFormeJuridique(m.formeJuridique)) out.push("forme");
  if (!adresseComplete(m.adresse)) out.push("adresse");
  if (!m.email?.trim() && !m.telephone?.trim()) out.push("contact");
  return out;
}

export type SaisieMentions = { raisonSociale: string; formeJuridique: FormeJuridique | ""; adresse: string; conditions: string };

/** Vérifie la saisie des mentions. Les champs peuvent rester vides (la cave remplit quand elle veut TWINT), jamais trop longs. */
export function lireMentions(v: { raisonSociale: string; formeJuridique: string; adresse: string; conditions: string }): { ok: true; valeurs: SaisieMentions } | { ok: false; erreur: string } {
  const raisonSociale = v.raisonSociale.trim();
  const adresse = v.adresse.trim();
  const conditions = v.conditions.trim();
  const forme = v.formeJuridique.trim();
  if (raisonSociale.length > MENTIONS_MAX.raisonSociale) return { ok: false, erreur: `Le nom légal tient en ${MENTIONS_MAX.raisonSociale} caractères.` };
  if (!adresse) return { ok: false, erreur: "L'adresse de la cave ne peut pas être vide : c'est aussi le lieu de rendez-vous par défaut." };
  if (adresse.length > MENTIONS_MAX.adresse) return { ok: false, erreur: `L'adresse tient en ${MENTIONS_MAX.adresse} caractères.` };
  if (conditions.length > MENTIONS_MAX.conditions) return { ok: false, erreur: `Tes conditions tiennent en ${MENTIONS_MAX.conditions} caractères.` };
  if (forme && !estFormeJuridique(forme)) return { ok: false, erreur: "Choisis la forme juridique dans la liste." };
  return { ok: true, valeurs: { raisonSociale, formeJuridique: forme as FormeJuridique | "", adresse, conditions } };
}
