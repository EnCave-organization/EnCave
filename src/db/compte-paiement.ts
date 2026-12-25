/**
 * E8.6 — Le compte Stripe de la cave (D-083) : relié par le propriétaire, tenu à jour par les avis de Stripe.
 * Les appels à Stripe restent hors de ce fichier (et hors transaction) : il ne fait qu'écrire en base.
 */
import { and, count, eq } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { caves, journal } from "./schema";
import { compteDuMode, configPaiement, peutRelierStripe, PaiementReelIndisponible } from "@/connecteurs/paiement/prestataire";
import type { EtatCompte } from "@/connecteurs/paiement/stripe";
import { empreinteMentions, ReglagePerime } from "@/domaine/caves/empreinte";
import type { SaisieMentions } from "@/domaine/caves/mentions";

/** Le compte Stripe créé pour la cave : gardé tout de suite, pour reprendre l'inscription là où elle s'est arrêtée. */
export function garderCompte(caveId: string, compte: string, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const [cave] = await tx.select({ demonstration: caves.demonstration }).from(caves).where(eq(caves.id, caveId));
      if (!cave || !peutRelierStripe(cave)) throw new PaiementReelIndisponible();
      await tx.update(caves).set({ paiementCompte: compte, paiementCompteReel: configPaiement().mode === "reel", paiementPret: false, paiementTwint: false }).where(eq(caves.id, caveId));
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
  const [c] = await sansCave((tx) => tx.select({ id: caves.id, demonstration: caves.demonstration, paiementCompte: caves.paiementCompte, paiementCompteReel: caves.paiementCompteReel }).from(caves).where(eq(caves.paiementCompte, compte)), b);
  return c && compteDuMode(c) ? c.id : null;
}

/**
 * Recommencer l'inscription avec un nouveau compte Stripe (mot de passe perdu, mauvaise adresse e-mail chez Stripe).
 * Seulement tant que le compte n'accepte pas de paiements : un compte prêt ne se remplace pas d'un geste.
 * L'ancien compte reste chez Stripe, noté au journal.
 */
export function oublierCompte(caveId: string, b?: Base): Promise<boolean> {
  return avecCave(
    caveId,
    async (tx) => {
      const [c] = await tx.select({ compte: caves.paiementCompte, pret: caves.paiementPret }).from(caves).where(eq(caves.id, caveId)).for("update");
      if (!c?.compte || c.pret) return false;
      await tx.update(caves).set({ paiementCompte: null, paiementCompteReel: false, paiementPret: false, paiementTwint: false }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: ACTION_ABANDON, details: { compte: c.compte } });
      return true;
    },
    b,
  );
}

const ACTION_ABANDON = "paiement_compte_abandonne";

/** Combien de comptes la cave a déjà abandonnés : la création suivante prend une nouvelle clé d'idempotence. */
export async function comptesAbandonnes(caveId: string, b?: Base): Promise<number> {
  const [r] = await avecCave(caveId, (tx) => tx.select({ n: count() }).from(journal).where(and(eq(journal.caveId, caveId), eq(journal.action, ACTION_ABANDON))), b);
  return r?.n ?? 0;
}

const COLONNES_MENTIONS = { raisonSociale: caves.raisonSociale, formeJuridique: caves.formeJuridique, adresse: caves.adresse, conditionsParticulieres: caves.conditionsParticulieres };

/**
 * TWINT (Stripe) — Les mentions légales et les conditions propres à la cave, montrées sur sa page de réservation.
 * `version` : l'empreinte affichée par le formulaire, refusée si les mentions ont changé depuis. Rend la nouvelle.
 */
export function enregistrerMentions(caveId: string, m: SaisieMentions, b?: Base, version?: string): Promise<string> {
  return avecCave(
    caveId,
    async (tx) => {
      const [avant] = await tx.select(COLONNES_MENTIONS).from(caves).where(eq(caves.id, caveId)).for("no key update");
      if (version !== undefined && version !== empreinteMentions(avant)) throw new ReglagePerime();
      const [apres] = await tx
        .update(caves)
        .set({ raisonSociale: m.raisonSociale, formeJuridique: m.formeJuridique, adresse: m.adresse, conditionsParticulieres: m.conditions })
        .where(eq(caves.id, caveId))
        .returning(COLONNES_MENTIONS);
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "mentions_enregistrees" });
      return empreinteMentions(apres);
    },
    b,
  );
}
