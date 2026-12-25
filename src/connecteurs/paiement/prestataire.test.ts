import { describe, expect, it } from "vitest";
import { configPaiement, enLigneDisponible, paiementVisible, PaiementReelIndisponible, prestatairePour } from "./prestataire";
import { etatDepuisCompte, lireSessionObjet } from "./stripe";
import type Stripe from "stripe";

it("une vraie cave ne simule jamais, même avec un ancien compte de test prêt", () => {
  const cave = { demonstration: false, paiementCompteReel: true, paiementCompte: "acct_1", paiementPret: true };
  const reel = configPaiement({ STRIPE_SECRET_KEY: "sk_live_faux", PAIEMENTS_MODE: "reel" });
  expect(enLigneDisponible({ ...cave, paiementCompteReel: false }, reel)).toBe(false);
  for (const config of [configPaiement({}), configPaiement({ STRIPE_SECRET_KEY: "sk_test_faux" })]) {
    expect(enLigneDisponible(cave, config)).toBe(false);
    expect(() => prestatairePour(cave, config)).toThrow(PaiementReelIndisponible);
  }
});

it("l'argent en ligne se montre à une cave qui peut encaisser, relier Stripe, ou qui l'a déjà relié", () => {
  const cave = { demonstration: false, paiementCompteReel: false, paiementCompte: null, paiementPret: false };
  const reel = configPaiement({ STRIPE_SECRET_KEY: "sk_live_faux", PAIEMENTS_MODE: "reel" });
  for (const config of [configPaiement({}), configPaiement({ STRIPE_SECRET_KEY: "sk_test_faux" }), configPaiement({ PAIEMENTS_MODE: "reel" })]) {
    expect(paiementVisible(cave, config)).toBe(false);
    expect(paiementVisible({ ...cave, paiementCompte: "acct_1" }, config)).toBe(true);
  }
  expect(paiementVisible(cave, reel)).toBe(true);
  expect(paiementVisible({ ...cave, demonstration: true }, configPaiement({}))).toBe(true);
});

describe("D-083 — le garde-fou du paiement", () => {
  it("sans clé : simulation ; clé de test : Stripe en test ; clé réelle seule : rien de réel", () => {
    expect(configPaiement({})).toEqual({ mode: "simulation", cle: null });
    expect(configPaiement({ STRIPE_SECRET_KEY: "sk_test_abc" })).toEqual({ mode: "test", cle: "sk_test_abc" });
    expect(configPaiement({ STRIPE_SECRET_KEY: "sk_live_abc" })).toEqual({ mode: "simulation", cle: null });
    expect(configPaiement({ STRIPE_SECRET_KEY: "sk_live_abc", PAIEMENTS_MODE: "reel" })).toEqual({ mode: "reel", cle: "sk_live_abc" });
    // Décision réelle avec une clé de test : pas de Stripe, et pas de simulation non plus.
    expect(configPaiement({ STRIPE_SECRET_KEY: "sk_test_abc", PAIEMENTS_MODE: "reel" })).toEqual({ mode: "reel", cle: null });
  });

  it("par cave : Stripe seulement pour un compte relié et prêt ; en réel, jamais de simulation", () => {
    const test = configPaiement({ STRIPE_SECRET_KEY: "sk_test_abc" });
    const reel = configPaiement({ STRIPE_SECRET_KEY: "sk_live_abc", PAIEMENTS_MODE: "reel" });
    expect(prestatairePour({ demonstration: true, paiementCompteReel: false, paiementCompte: "acct_1", paiementPret: true }, test)).toEqual({ nom: "stripe", compte: "acct_1", test: true });
    expect(prestatairePour({ demonstration: true, paiementCompteReel: false, paiementCompte: "acct_1", paiementPret: false }, test)).toEqual({ nom: "simulation" });
    expect(prestatairePour({ demonstration: true, paiementCompteReel: false, paiementCompte: null, paiementPret: false }, test)).toEqual({ nom: "simulation" });
    expect(prestatairePour({ demonstration: false, paiementCompteReel: true, paiementCompte: "acct_1", paiementPret: true }, reel)).toEqual({ nom: "stripe", compte: "acct_1", test: false });
    expect(() => prestatairePour({ demonstration: false, paiementCompteReel: true, paiementCompte: null, paiementPret: false }, reel)).toThrow(PaiementReelIndisponible);
    expect(() => prestatairePour({ demonstration: false, paiementCompteReel: true, paiementCompte: "acct_1", paiementPret: false }, reel)).toThrow(PaiementReelIndisponible);
  });
});

describe("Retour de Sam (5.12.2026) — le paiement sur place ne bloque jamais, Stripe est facultatif", () => {
  it("le paiement en ligne se propose quand le prestataire est prêt ; sinon l'offre retombe sur « sur place », sans refuser le visiteur", () => {
    const test = configPaiement({ STRIPE_SECRET_KEY: "sk_test_abc" });
    const reel = configPaiement({ STRIPE_SECRET_KEY: "sk_live_abc", PAIEMENTS_MODE: "reel" });
    const essai = configPaiement({});
    expect(enLigneDisponible({ demonstration: true, paiementCompteReel: false, paiementCompte: "acct_1", paiementPret: true }, test)).toBe(true);
    expect(enLigneDisponible({ demonstration: true, paiementCompteReel: false, paiementCompte: null, paiementPret: false }, test)).toBe(true); // simulé : la démonstration continue
    expect(enLigneDisponible({ demonstration: true, paiementCompteReel: false, paiementCompte: null, paiementPret: false }, essai)).toBe(true);
    expect(enLigneDisponible({ demonstration: false, paiementCompteReel: true, paiementCompte: "acct_1", paiementPret: true }, reel)).toBe(true);
    expect(enLigneDisponible({ demonstration: false, paiementCompteReel: true, paiementCompte: null, paiementPret: false }, reel)).toBe(false);
    expect(enLigneDisponible({ demonstration: false, paiementCompteReel: true, paiementCompte: "acct_1", paiementPret: false }, reel)).toBe(false);
  });
});

describe("D-083 — ce qu'EnCave lit chez Stripe", () => {
  it("une session payée par TWINT, par carte, ouverte, expirée", () => {
    const base = { id: "cs_1", url: "https://checkout.stripe.com/x", metadata: { encave_paiement: "p1" } };
    const pi = (type: string) => ({ id: "pi_1", payment_method: { type } });
    const s = (x: object) => lireSessionObjet({ ...base, ...x } as unknown as Stripe.Checkout.Session);
    expect(s({ status: "complete", payment_status: "paid", payment_intent: pi("twint") })).toMatchObject({ etat: "payee", moyen: "twint", paymentIntent: "pi_1", paiementId: "p1" });
    expect(s({ status: "complete", payment_status: "paid", payment_intent: pi("card") })).toMatchObject({ etat: "payee", moyen: "carte" });
    expect(s({ status: "complete", payment_status: "unpaid", payment_intent: "pi_1" })).toMatchObject({ etat: "attente", moyen: null, paymentIntent: "pi_1" });
    expect(s({ status: "open", payment_status: "unpaid", payment_intent: null })).toMatchObject({ etat: "ouverte", paymentIntent: null });
    expect(s({ status: "expired", payment_status: "unpaid", payment_intent: null })).toMatchObject({ etat: "expiree" });
  });

  it("un compte : prêt quand Stripe accepte les paiements, TWINT seulement une fois actif", () => {
    expect(etatDepuisCompte({ charges_enabled: true, details_submitted: true, capabilities: { twint_payments: "active" } } as Stripe.Account)).toEqual({ pret: true, twint: true, inscriptionFaite: true });
    expect(etatDepuisCompte({ charges_enabled: true, details_submitted: true, capabilities: { twint_payments: "pending" } } as Stripe.Account)).toEqual({ pret: true, twint: false, inscriptionFaite: true });
    expect(etatDepuisCompte({ charges_enabled: false, details_submitted: false } as Stripe.Account)).toEqual({ pret: false, twint: false, inscriptionFaite: false });
  });
});
