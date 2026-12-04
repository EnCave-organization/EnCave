/**
 * E8.6 — Le compte Stripe de la cave (D-083) : relié par le propriétaire, tenu à jour par les avis de Stripe.
 * Les appels à Stripe restent hors de ce fichier (et hors transaction) : il ne fait qu'écrire en base.
 */
import { eq } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { caves, journal } from "./schema";
import type { EtatCompte } from "@/connecteurs/paiement/stripe";

/** Le compte Stripe créé pour la cave : gardé tout de suite, pour reprendre l'inscription là où elle s'est arrêtée. */
export function garderCompte(caveId: string, compte: string, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ paiementCompte: compte, paiementPret: false, paiementTwint: false }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "paiement_compte_cree", details: { compte } });
    },
    b,
  );
}

/** L'état du compte, tel que Stripe le donne : accepte-t-il les paiements, TWINT est-il actif. */
export function noterEtatCompte(caveId: string, etat: EtatCompte, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const [avant] = await tx.select({ pret: caves.paiementPret, twint: caves.paiementTwint }).from(caves).where(eq(caves.id, caveId));
      if (avant && avant.pret === etat.pret && avant.twint === etat.twint) return;
      await tx.update(caves).set({ paiementPret: etat.pret, paiementTwint: etat.twint }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "paiement_compte_etat", details: { pret: etat.pret, twint: etat.twint } });
    },
    b,
  );
}

/** La cave d'un compte Stripe (avis de Stripe) ; aucune si le compte n'est relié à aucune cave. */
export async function caveDuCompte(compte: string, b?: Base): Promise<string | null> {
  if (!/^acct_[A-Za-z0-9]+$/.test(compte)) return null;
  const [c] = await sansCave((tx) => tx.select({ id: caves.id }).from(caves).where(eq(caves.paiementCompte, compte)), b);
  return c?.id ?? null;
}
