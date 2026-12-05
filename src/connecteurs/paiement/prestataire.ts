/**
 * E8 — Le prestataire de paiement d'une cave (D-079, D-083) : la simulation, ou Stripe Connect.
 *
 * Chaque cave a son propre compte Stripe, relié à EnCave (paiements directs) : l'argent arrive chez elle,
 * EnCave ne le touche jamais et ne prend pas de commission (D-066). Le mode vient de la clé posée dans Vercel :
 * - pas de clé Stripe : tout est simulé (mode essai) ;
 * - une clé de test (`sk_test_…`) : Stripe en mode test pour les caves reliées, aucun argent réel ; les autres restent simulées ;
 * - une clé réelle (`sk_live_…`) : seulement avec `PAIEMENTS_MODE=reel`, décision écrite de Sam. Sans elle, rien de réel.
 */
import { randomBytes } from "node:crypto";

export type ConfigPaiement = { mode: "simulation" | "test" | "reel"; cle: string | null };

const CLE_TEST = /^(sk|rk)_test_/;
const CLE_REELLE = /^(sk|rk)_live_/;

/** Le garde-fou : de l'argent réel seulement avec une clé réelle et `PAIEMENTS_MODE=reel`. */
export function configPaiement(env: Record<string, string | undefined> = process.env): ConfigPaiement {
  const cle = env.STRIPE_SECRET_KEY?.trim() || null;
  if (env.PAIEMENTS_MODE === "reel") return { mode: "reel", cle: cle && CLE_REELLE.test(cle) ? cle : null };
  if (cle && CLE_TEST.test(cle)) return { mode: "test", cle };
  return { mode: "simulation", cle: null };
}

export type CaveAPayer = { paiementCompte: string | null; paiementPret: boolean };

export type Prestataire = { nom: "simulation" } | { nom: "stripe"; compte: string; test: boolean };

export const SIMULATION: Prestataire = { nom: "simulation" };

/** Une référence de simulation (session, remboursement) : rien chez un prestataire. */
export const referenceSimulee = (prefixe: string) => `${prefixe}_${randomBytes(12).toString("hex")}`;

export class PaiementReelIndisponible extends Error {}

/**
 * Le prestataire d'une cave. En test, une cave pas encore reliée reste simulée (la démonstration continue de marcher).
 * En réel, on refuse plutôt que de faire semblant : un visiteur ne doit jamais croire avoir payé.
 */
export function prestatairePour(cave: CaveAPayer, config: ConfigPaiement = configPaiement()): Prestataire {
  if (config.mode === "simulation") return SIMULATION;
  if (config.cle && cave.paiementCompte && cave.paiementPret) return { nom: "stripe", compte: cave.paiementCompte, test: config.mode === "test" };
  if (config.mode === "test") return SIMULATION;
  throw new PaiementReelIndisponible(cave.paiementCompte ? "Le compte Stripe de la cave n'accepte pas encore de paiements." : "La cave n'a pas relié de compte de paiement.");
}

/**
 * Stripe est facultatif (retour de Sam, 5.12.2026) : une offre à payer en ligne se propose seulement quand un prestataire
 * peut encaisser. Sinon elle retombe sur « paiement sur place » : le visiteur réserve, il n'est jamais refusé faute de Stripe.
 */
export function enLigneDisponible(cave: CaveAPayer, config: ConfigPaiement = configPaiement()): boolean {
  try {
    prestatairePour(cave, config);
    return true;
  } catch (e) {
    if (e instanceof PaiementReelIndisponible) return false;
    throw e;
  }
}
