import { stripeAutorise } from "@/domaine/paiement/disponibilite";
import { randomBytes } from "node:crypto";

export type ConfigPaiement = { mode: "simulation" | "test" | "reel"; cle: string | null };

/** Le garde-fou : de l'argent réel seulement avec une clé réelle et `PAIEMENTS_MODE=reel`. */
export function configPaiement(env: Record<string, string | undefined> = process.env): ConfigPaiement {
  const cle = env.STRIPE_SECRET_KEY?.trim() || null;
  if (env.PAIEMENTS_MODE === "reel") return { mode: "reel", cle: stripeAutorise(false, "reel", cle) ? cle : null };
  if (stripeAutorise(true, "test", cle)) return { mode: "test", cle };
  return { mode: "simulation", cle: null };
}

export type CaveAPayer = { demonstration: boolean; paiementCompteReel: boolean; paiementCompte: string | null; paiementPret: boolean };

export type Prestataire = { nom: "simulation" } | { nom: "stripe"; compte: string; test: boolean };

export const SIMULATION: Prestataire = { nom: "simulation" };

/** Une référence de simulation (session, remboursement) : rien chez un prestataire. */
export const referenceSimulee = (prefixe: string) => `${prefixe}_${randomBytes(12).toString("hex")}`;

export class PaiementReelIndisponible extends Error {}

export function peutRelierStripe(cave: Pick<CaveAPayer, "demonstration">, config = configPaiement()) {
  return stripeAutorise(cave.demonstration, config.mode, config.cle);
}

/** Un compte de test ne devient pas réel lors d'un changement de clé. */
export function compteDuMode(cave: Pick<CaveAPayer, "demonstration" | "paiementCompte" | "paiementCompteReel">, config = configPaiement()) {
  return peutRelierStripe(cave, config) && cave.paiementCompteReel === (config.mode === "reel") ? cave.paiementCompte : null;
}

export function prestatairePour(cave: CaveAPayer, config: ConfigPaiement = configPaiement()): Prestataire {
  const compte = compteDuMode(cave, config);
  if (compte && cave.paiementPret) return { nom: "stripe", compte, test: config.mode === "test" };
  if (cave.demonstration && config.mode !== "reel") return SIMULATION;
  throw new PaiementReelIndisponible(cave.paiementCompte ? "Le compte Stripe de la cave n'accepte pas encore de paiements." : "La cave n'a pas relié de compte de paiement.");
}

/** L'argent en ligne se montre à une cave qui peut encaisser, qui peut relier Stripe, ou qui l'a déjà relié. Sinon, l'écran resterait vide. */
export function paiementVisible(cave: CaveAPayer, config: ConfigPaiement = configPaiement()): boolean {
  return enLigneDisponible(cave, config) || peutRelierStripe(cave, config) || !!cave.paiementCompte;
}

/**
 * Stripe est facultatif (retour de Sam, 5.12.2026) : une offre à payer en ligne se propose seulement quand un prestataire
 * peut encaisser. Sinon elle retombe sur « paiement sur place » : le visiteur réserve, il n'est jamais refusé faute de Stripe.
 */
export function enLigneDisponible(cave: CaveAPayer, config: ConfigPaiement = configPaiement()): boolean {
  return (cave.demonstration && config.mode !== "reel") || (cave.paiementPret && !!compteDuMode(cave, config));
}
