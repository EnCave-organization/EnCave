/**
 * E8 — Le prestataire de paiement (D-079). Aujourd'hui : la simulation, en mode essai. Aucun argent ne bouge.
 *
 * Stripe Connect est retenu (D-066, D-079) : chaque cave a son propre compte Stripe, relié à EnCave, et
 * l'argent arrive directement chez elle. Le jour où Sam ouvre le compte de plateforme et qu'une cave relie
 * le sien, un second prestataire prend la place de la simulation derrière ces deux fonctions, sans toucher
 * aux écrans ni aux règles. Tant que `PAIEMENTS_MODE` n'est pas « reel », tout reste simulé.
 */
import { randomBytes } from "node:crypto";
import type { FournisseurPaiement } from "@/domaine/paiement/choix";

export type ConfigPaiement = { mode: "simulation" | "reel" };

/** Le garde-fou : rien de réel sans une décision écrite de Sam (variable `PAIEMENTS_MODE=reel`). */
export function configPaiement(env: Record<string, string | undefined> = process.env): ConfigPaiement {
  return { mode: env.PAIEMENTS_MODE === "reel" ? "reel" : "simulation" };
}

export type Prestataire = {
  nom: FournisseurPaiement;
  /** Une session de paiement : la référence à garder, et l'adresse où envoyer le visiteur. */
  creerSession(p: { montantCentimes: number; description: string; adressePaiement: string }): { reference: string; url: string };
  /** Un remboursement, total ou partiel, d'un encaissement déjà réussi. */
  rembourser(p: { referenceEncaissement: string; montantCentimes: number }): { reference: string };
};

const reference = (prefixe: string) => `${prefixe}_${randomBytes(12).toString("hex")}`;

/** La simulation : le visiteur passe par une page d'EnCave qui dit clairement que rien n'est débité. */
export const SIMULATION: Prestataire = {
  nom: "simulation",
  creerSession: ({ adressePaiement }) => ({ reference: reference("sim"), url: adressePaiement }),
  rembourser: () => ({ reference: reference("sim_re") }),
};

export class PaiementReelIndisponible extends Error {}

/**
 * Le prestataire d'une cave. Le mode réel n'est pas branché : il faut d'abord le compte de plateforme
 * Stripe au nom d'EnCave (Sam) et le compte relié de la cave. On refuse plutôt que de faire semblant.
 */
export function prestatairePour(cave: { paiementCompte: string | null }, config: ConfigPaiement = configPaiement()): Prestataire {
  if (config.mode === "simulation") return SIMULATION;
  throw new PaiementReelIndisponible(cave.paiementCompte ? "Le paiement réel par Stripe n'est pas encore branché." : "La cave n'a pas relié de compte de paiement.");
}
