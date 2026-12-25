// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal, messagesVisiteur, paiements, reservations } from "./schema";
import { creerOffre, listerOffres, publierOffre, trouverCave, type Cave } from "./offres";
import { remettreDemoAZero, semer, vendrediDemo } from "./seed";
import { ajouterHoraires } from "./calendrier";
import { annulerReservation, chargerListe, SaisieReservationRefusee } from "./reservations";
import { definirIncompatibles } from "./calendrier";
import { reserverEnLigne, type DemandeEnLigne } from "./en-ligne";
import { expedierReponses } from "./demandes";
import { configEnvoi } from "@/domaine/notifications/regles";
import { apercuMessage } from "./notifications";
import { confirmerPaiement, confirmerPaiementStripe, executerRemboursements, lirePaiementVisiteur, lireReleve, ouvrirPaiementStripe, rembourserManuellement, type PorteStripe } from "./paiements";
import { empreinteMentions, ReglagePerime } from "@/domaine/caves/empreinte";
import { garderCompte, noterEtatCompte, caveDuCompte, oublierCompte, comptesAbandonnes, enregistrerMentions } from "./compte-paiement";
import type { SessionLue, DemandeSession } from "@/connecteurs/paiement/stripe";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { signerFormulaire } from "@/domaine/module/regles";
import { ajouterJours, dateLocale } from "@/domaine/calendrier/heure";
import { totauxReleve } from "@/domaine/paiement/regles";

/**
 * E8 avec Stripe en mode test (D-083) : un faux Stripe remplace le réseau. On vérifie ce qu'EnCave en fait :
 * page de paiement reprise, confirmation unique, argent reçu sans place rendu, remboursements partis une seule fois.
 */
// Les places tenues pendant le paiement se comparent à l'heure de la base : le test vit au présent.
const MAINTENANT = new Date();
const JOUR = ajouterJours(dateLocale(MAINTENANT), 3);
const MOIS = dateLocale(MAINTENANT).slice(0, 7);
const CLE = "cle-de-test";
let b: Base;
let fermer: () => Promise<void>;
let n = 0;

async function nouvelleCave(slug: string, demonstration = true): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, demonstration, nom: slug, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 6, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48, email: `${slug}@example.com`,
        moduleMaxParVisiteur: 100, moduleMaxParAdresse: 100,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offre(cave: Cave, m: Record<string, unknown>) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "6", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [], ...m,
  });
  const id = await creerOffre(cave, s, b);
  expect(await publierOffre(cave, id, ["de", "en"], b)).toEqual({ ok: true });
  await ajouterHoraires(cave.id, id, [1, 2, 3, 4, 5, 6, 7], "10:00", b);
  return id;
}

const demande = (offreId: string, m: Partial<DemandeEnLigne> = {}): DemandeEnLigne => ({
  offreId, date: JOUR, heure: "10:00", adultes: 2, enfants: 0, options: [], nom: "Anna Müller", email: `anna${++n}@example.com`,
  telephone: "", remarques: "", accord: false, cleSoumission: crypto.randomUUID(), langue: "fr", jetonFormulaire: signerFormulaire(new Date(MAINTENANT.getTime() - 10_000), CLE), piege: "", ...m,
});
const ctx = () => ({ maintenant: MAINTENANT, adresseIp: `198.51.100.${++n % 250}`, cle: CLE });

async function reserver(cave: Cave, offreId: string, m: Partial<DemandeEnLigne> = {}) {
  const r = await reserverEnLigne(cave, demande(offreId, m), ctx(), b);
  if (!r.ok || !r.jeton) throw new Error(`refusé : ${JSON.stringify(r)}`);
  const [ligne] = await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.jeton, r.jeton!)), b);
  return { ...r, id: ligne.id, jeton: r.jeton };
}
const mouvements = (cave: Cave, id: string) => avecCave(cave.id, (tx) => tx.select().from(paiements).where(eq(paiements.reservationId, id)), b);
const messages = (cave: Cave, id: string) => avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, id)), b);
const statut = async (cave: Cave, id: string) => (await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, id)), b))[0].statut;
async function refus(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) return e.message;
    throw e;
  }
  throw new Error("accepté à tort");
}

/** Un faux Stripe : des sessions en mémoire, qu'un test peut « payer ». */
function fauxStripe() {
  const sessions = new Map<string, SessionLue & { demande: DemandeSession }>();
  const remboursements: { compte: string; pi: string; montant: number; cle: string }[] = [];
  let k = 0;
  const porte: PorteStripe = {
    creerSession: async (d) => {
      const id = `cs_test_${++k}`;
      const s = { id, etat: "ouverte" as const, url: `https://checkout.stripe.test/${id}`, paymentIntent: null, moyen: null, paiementId: d.paiementId, demande: d };
      sessions.set(id, s);
      return s;
    },
    lireSession: async (_compte, id) => sessions.get(id)!,
    rembourser: async (compte, pi, montant, cle) => {
      remboursements.push({ compte, pi, montant, cle });
      return { id: `re_${remboursements.length}`, etat: "reussi" };
    },
  };
  const payer = (id: string, moyen: "twint" | "carte" = "twint") => {
    const s = sessions.get(id)!;
    sessions.set(id, { ...s, etat: "payee", paymentIntent: `pi_${id}`, moyen });
  };
  return { porte, sessions, remboursements, payer };
}

const ADRESSES = { succes: "https://encave.test/retour?session={CHECKOUT_SESSION_ID}", annulation: "https://encave.test/payer" };

async function caveStripe(slug: string): Promise<Cave & { compte: string }> {
  const cave = await nouvelleCave(slug);
  const compte = `acct_${slug.replace(/[^a-z0-9]/g, "")}`;
  await garderCompte(cave.id, compte, b);
  await noterEtatCompte(cave.id, { pret: true, twint: true, inscriptionFaite: true }, b);
  return { ...(await trouverCave(slug, b))!, compte };
}

const avant = process.env.STRIPE_SECRET_KEY;
beforeAll(async () => {
  process.env.STRIPE_SECRET_KEY = "sk_test_faux";
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(async () => {
  process.env.STRIPE_SECRET_KEY = avant;
  await fermer();
});

describe("Retour de Sam (5.12.2026) — Stripe facultatif, démo remise à zéro", () => {
  it("une offre à payer en ligne se réserve sur place quand la cave n'a pas Stripe en réel : le visiteur n'est jamais refusé", async () => {
    const cave = await nouvelleCave("sans-stripe-reel", false);
    const o = await offre(cave, { modePaiement: "complet" });
    const modeAvant = process.env.PAIEMENTS_MODE;
    const cleAvant = process.env.STRIPE_SECRET_KEY;
    process.env.PAIEMENTS_MODE = "reel";
    process.env.STRIPE_SECRET_KEY = "sk_live_faux";
    try {
      const r = await reserver(cave, o);
      expect(r.issue).toBe("confirmee");
      expect(await statut(cave, r.id)).toBe("confirmee");
      expect(await mouvements(cave, r.id)).toHaveLength(0);
    } finally {
      process.env.PAIEMENTS_MODE = modeAvant;
      if (modeAvant === undefined) delete process.env.PAIEMENTS_MODE;
      process.env.STRIPE_SECRET_KEY = cleAvant;
    }
  });

  it("la démo remise à zéro : la Soirée raclette se paie en ligne par Stripe, le compte de test relié est gardé", async () => {
    const id = await semer(b);
    await garderCompte(id, "acct_demo_test", b);
    await noterEtatCompte(id, { pret: true, twint: true, inscriptionFaite: true }, b);
    await remettreDemoAZero(id, b);
    const cave = (await trouverCave("trois-murets", b))!;
    expect(cave).toMatchObject({ paiementCompte: "acct_demo_test", paiementPret: true });
    const liste = await listerOffres(id, b);
    const raclette = liste.find((x) => x.textes.some((t) => t.titre === "Soirée raclette et Cornalin"))!;
    expect(raclette.modePaiement).toBe("complet");
    // Une réservation de visiteur sur la soirée : à payer, chez Stripe.
    await avecCave(id, (tx) => tx.update(caves).set({ moduleMaxParVisiteur: 100, moduleMaxParAdresse: 100 }).where(eq(caves.id, id)), b);
    // Les dates de la démo suivent le jour du semis : la première soirée est un vendredi dans environ deux semaines.
    const soiree = vendrediDemo(dateLocale(new Date()), 14);
    const jourDemo = new Date();
    const d = demande(raclette.id, { date: soiree, heure: "19:00", adultes: 2, enfants: 1, jetonFormulaire: signerFormulaire(new Date(jourDemo.getTime() - 10_000), CLE) });
    const r = await reserverEnLigne(cave, d, { ...ctx(), maintenant: jourDemo }, b);
    expect(r).toMatchObject({ ok: true, issue: "paiement" });
    const [p] = await avecCave(id, (tx) => tx.select().from(paiements).where(eq(paiements.etat, "en_attente")), b);
    expect(p).toMatchObject({ fournisseur: "stripe", montantCentimes: 16000 });
  });

  it("la démo montre un paiement en ligne déjà encaissé pour la soirée, pour tester remboursement et relevé", async () => {
    const id = await semer(b);
    await remettreDemoAZero(id, b);
    const lignes = await avecCave(id, (tx) => tx.select().from(paiements), b);
    expect(lignes.filter((l) => l.sens === "encaissement" && l.etat === "reussi")).toHaveLength(1);
  });
});

describe("E8.6 — le compte Stripe de la cave", () => {
  it("relié, prêt, TWINT actif : la cave se retrouve par son compte ; un compte inconnu ne donne aucune cave", async () => {
    const cave = await caveStripe("stripe-compte");
    expect(cave).toMatchObject({ paiementCompte: cave.compte, paiementPret: true, paiementTwint: true });
    expect(await caveDuCompte(cave.compte, b)).toBe(cave.id);
    expect(await caveDuCompte("acct_inconnu", b)).toBeNull();
    expect(await caveDuCompte("' or 1=1 --", b)).toBeNull();
  });

  it("la base refuse de relier un compte de test à une vraie cave", async () => {
    const cave = await nouvelleCave("vraie-sans-test", false);
    await expect(garderCompte(cave.id, "acct_interdit", b)).rejects.toThrow();
    expect((await trouverCave(cave.slug, b))!.paiementCompte).toBeNull();
  });

  it("recommencer : seulement tant que le compte n'est pas prêt ; chaque abandon est compté pour une nouvelle création", async () => {
    const cave = await nouvelleCave("stripe-recommencer");
    expect(await oublierCompte(cave.id, b)).toBe(false);
    await garderCompte(cave.id, "acct_bloque", b);
    expect(await oublierCompte(cave.id, b)).toBe(true);
    expect((await trouverCave("stripe-recommencer", b))!.paiementCompte).toBeNull();
    expect(await comptesAbandonnes(cave.id, b)).toBe(1);
    await garderCompte(cave.id, "acct_pret", b);
    await noterEtatCompte(cave.id, { pret: true, twint: false, inscriptionFaite: true }, b);
    expect(await oublierCompte(cave.id, b)).toBe(false);
    expect((await trouverCave("stripe-recommencer", b))!.paiementCompte).toBe("acct_pret");
    expect(await comptesAbandonnes(cave.id, b)).toBe(1);
  });

  it("TWINT : les mentions légales s'enregistrent pour la seule cave, et se lisent sur sa fiche", async () => {
    const cave = await nouvelleCave("stripe-mentions");
    const autre = await nouvelleCave("stripe-mentions-autre");
    await enregistrerMentions(cave.id, { raisonSociale: "Claire Dubuis", formeJuridique: "raison_individuelle", adresse: "Chemin des Murets 3, 1926 Fully", conditions: "Chiens bienvenus." }, b);
    expect(await trouverCave("stripe-mentions", b)).toMatchObject({ raisonSociale: "Claire Dubuis", formeJuridique: "raison_individuelle", adresse: "Chemin des Murets 3, 1926 Fully", conditionsParticulieres: "Chiens bienvenus." });
    expect(await trouverCave("stripe-mentions-autre", b)).toMatchObject({ raisonSociale: "", adresse: autre.adresse });
  });

  it("mentions dans deux onglets : l'ancien n'écrase rien ; le même onglet enregistre deux fois de suite", async () => {
    const cave = await nouvelleCave("stripe-mentions-onglets");
    const m = { raisonSociale: "Claire Dubuis", formeJuridique: "raison_individuelle" as const, adresse: "Chemin des Murets 3, 1926 Fully", conditions: "" };
    const affichee = empreinteMentions(cave);
    const apres = await enregistrerMentions(cave.id, m, b, affichee);
    await expect(enregistrerMentions(cave.id, { ...m, raisonSociale: "Vieil onglet" }, b, affichee)).rejects.toThrow(ReglagePerime);
    expect((await trouverCave("stripe-mentions-onglets", b))!.raisonSociale).toBe("Claire Dubuis");
    await enregistrerMentions(cave.id, { ...m, conditions: "Chiens bienvenus." }, b, apres);
    expect((await trouverCave("stripe-mentions-onglets", b))!.conditionsParticulieres).toBe("Chiens bienvenus.");
  });

  it("une cave pas encore prête reste simulée en mode test", async () => {
    const cave = await nouvelleCave("stripe-pas-pret");
    await garderCompte(cave.id, "acct_paspret", b);
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    expect((await mouvements(cave, r.id)).map((m) => [m.fournisseur, m.reference.startsWith("sim_")])).toEqual([["simulation", true]]);
  });
});

describe("E8.2 — payer par Stripe", () => {
  it("la page de paiement : en CHF dans la langue du visiteur, reprise au second toucher ; payée, confirmée une seule fois ; le geste simulé ne vaut rien", async () => {
    const cave = await caveStripe("stripe-payer");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o, { langue: "de" });
    expect((await mouvements(cave, r.id)).map((m) => [m.fournisseur, m.etat, m.reference])).toEqual([["stripe", "en_attente", ""]]);
    expect(await lirePaiementVisiteur(cave, r.jeton, MAINTENANT, b)).toMatchObject({ etat: "a_payer", fournisseur: "stripe" });

    const ouverte = await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    expect(ouverte).toEqual({ url: "https://checkout.stripe.test/cs_test_1" });
    const d = s.sessions.get("cs_test_1")!.demande;
    expect(d).toMatchObject({ compte: cave.compte, montantCentimes: 5000, langue: "de", reservationId: r.id });
    expect(d.expireLe.getTime() - MAINTENANT.getTime()).toBeGreaterThanOrEqual(30 * 60_000);
    expect(await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b)).toEqual({ url: "https://checkout.stripe.test/cs_test_1" });
    expect(s.sessions.size).toBe(1);

    // Pas encore payé : rien ne bouge. Le geste simulé est refusé sur un paiement Stripe.
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("attente");
    await refus(confirmerPaiement(cave, r.jeton, "twint", MAINTENANT, b));
    expect(await statut(cave, r.id)).toBe("a_payer");

    s.payer("cs_test_1", "twint");
    expect(await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).toEqual({ issue: "payee", caveId: cave.id });
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("payee");
    expect(await statut(cave, r.id)).toBe("confirmee");
    expect((await mouvements(cave, r.id)).map((m) => [m.etat, m.moyen, m.reference])).toEqual([["reussi", "twint", "pi_cs_test_1"]]);
    expect((await messages(cave, r.id)).filter((m) => m.type === "confirmation")).toHaveLength(1);
    expect(await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b)).toEqual({ refus: "payee" });
    expect((await lireReleve(cave.id, MOIS, b)).map((l) => [l.montantCentimes, l.moyen, l.reference])).toEqual([[5000, "twint", "pi_cs_test_1"]]);
  });

  it("le compte d'une autre cave ne confirme rien chez une autre", async () => {
    const cave = await caveStripe("stripe-a");
    const autre = await caveStripe("stripe-b");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    expect((await confirmerPaiementStripe(autre.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("inconnu");
    expect(await statut(cave, r.id)).toBe("a_payer");
  });

  it("payé après le délai, créneau plein : l'argent est rendu en entier, la réservation tombe, le visiteur est prévenu", async () => {
    const cave = await caveStripe("stripe-tard");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet", personnesMax: "2" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    // Le délai passe, un autre visiteur prend les places.
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: new Date(MAINTENANT.getTime() - 60_000) }).where(eq(reservations.id, r.id)), b);
    await reserver(cave, o);
    s.payer("cs_test_1", "carte");
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("rembourse");
    expect(await statut(cave, r.id)).toBe("annulee_visiteur");
    expect((await mouvements(cave, r.id)).map((m) => [m.sens, m.etat, m.montantCentimes])).toEqual([
      ["encaissement", "reussi", 5000],
      ["remboursement", "en_attente", 5000],
    ]);
    expect((await messages(cave, r.id)).map((m) => m.type)).toEqual(["remboursement"]);
    expect(await lirePaiementVisiteur(cave, r.jeton, MAINTENANT, b)).toMatchObject({ etat: "expiree" });

    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(1);
    expect(s.remboursements).toEqual([{ compte: cave.compte, pi: "pi_cs_test_1", montant: 5000, cle: expect.any(String) }]);
    expect((await mouvements(cave, r.id)).map((m) => [m.sens, m.etat, m.reference])).toEqual([
      ["encaissement", "reussi", "pi_cs_test_1"],
      ["remboursement", "reussi", "re_1"],
    ]);
    // Un second passage (avis de Stripe en double, tâche du soir) ne rembourse rien de plus.
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("rembourse");
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(0);
    expect(s.remboursements).toHaveLength(1);
  });
});

describe("E8.3, E8.4 — rembourser par Stripe", () => {
  it("annulée par la cave : remboursement intégral noté dans l'action, parti chez Stripe juste après ; jamais deux fois", async () => {
    const cave = await caveStripe("stripe-annule");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);

    await annulerReservation(cave.id, r.id, "Empêchement de la cave", "", b);
    expect((await mouvements(cave, r.id)).map((m) => [m.sens, m.etat, m.fournisseur])).toEqual([
      ["encaissement", "reussi", "stripe"],
      ["remboursement", "en_attente", "stripe"],
    ]);
    // Déjà compté comme rendu : rien à rembourser de plus à la main.
    expect(await refus(rembourserManuellement(cave, r.id, 100, "", MAINTENANT, b))).toBeTruthy();
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(1);
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(0);
    expect(s.remboursements.map((x) => [x.pi, x.montant])).toEqual([["pi_cs_test_1", 5000]]);
    expect(totauxReleve(await lireReleve(cave.id, MOIS, b))).toEqual({ encaisse: 5000, rembourse: 5000, net: 0 });
  });

  it("deux remboursements égaux : seul le premier a abouti chez Stripe", async () => {
    const cave = await caveStripe("stripe-messages");
    const s = fauxStripe();
    const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);
    await rembourserManuellement(cave, r.id, 1000, "Geste", MAINTENANT, b);
    const premier = (await messages(cave, r.id)).find((m) => m.type === "remboursement")!;
    const sujet = async (id: string) => (await apercuMessage(cave, id, b))?.sujet;
    expect(await sujet(premier.id)).toContain("Remboursement lancé");
    await executerRemboursements(cave.id, MAINTENANT, s.porte, b);

    await rembourserManuellement(cave, r.id, 1000, "Second geste", MAINTENANT, b);
    const second = (await messages(cave, r.id)).find((m) => m.type === "remboursement" && m.id !== premier.id)!;
    await executerRemboursements(cave.id, MAINTENANT, {
      ...s.porte, rembourser: async () => ({ id: "re_2", etat: "reussi", differe: true }),
    }, b);
    expect(await sujet(premier.id)).toContain("Remboursement effectué");
    expect(await sujet(second.id)).toContain("Remboursement lancé");
  });

  it("Stripe injoignable : le remboursement reste en route et repart au passage suivant, avec la même clé", async () => {
    const cave = await caveStripe("stripe-panne");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);
    await rembourserManuellement(cave, r.id, 2000, "Geste", MAINTENANT, b);

    const cles: string[] = [];
    const enPanne: PorteStripe = { ...s.porte, rembourser: async (_c, _pi, _m, cle) => (cles.push(cle), Promise.reject(new Error("réseau"))) };
    const bilan = { fait: 0, echec: 0, alertes: [] as string[] };
    expect(await executerRemboursements(cave.id, MAINTENANT, enPanne, b, bilan)).toBe(0);
    expect(bilan.echec).toBe(1);
    await expedierReponses(cave.id, { config: configEnvoi({}), bilan, b });
    expect(bilan.alertes).toEqual([cave.nom + " — remboursements en attente : 1"]);
    expect((await mouvements(cave, r.id)).find((m) => m.sens === "remboursement")?.etat).toBe("en_attente");
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(1);
    expect(s.remboursements[0].cle).toBe(cles[0]);
    expect(s.remboursements[0].montant).toBe(2000);
  });

  it("Stripe refuse pour de bon : la ligne échoue et n'est plus rejouée", async () => {
    const cave = await caveStripe("stripe-refus");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);
    await rembourserManuellement(cave, r.id, 1000, "Geste", MAINTENANT, b);
    const refuse: PorteStripe = { ...s.porte, rembourser: async () => Promise.reject(Object.assign(new Error("charge_already_refunded"), { statusCode: 400 })) };
    const bilan = { fait: 0, echec: 0, alertes: [] as string[] };
    expect(await executerRemboursements(cave.id, MAINTENANT, refuse, b, bilan)).toBe(0);
    expect(bilan.echec).toBe(1);
    await expedierReponses(cave.id, { config: configEnvoi({}), bilan, b });
    expect(bilan.alertes).toEqual([cave.nom + " — remboursements échoués : 1"]);
    expect((await mouvements(cave, r.id)).find((m) => m.sens === "remboursement")?.etat).toBe("echoue");
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(0);
    expect(s.remboursements).toHaveLength(0);
  });
});

describe("Audit du 5.12.2026 — l'argent ne se compte jamais deux fois", () => {
  it("n° 1 : réservation annulée pendant que le visiteur paie ; Stripe prévient deux fois : un seul encaissement, un seul remboursement", async () => {
    const cave = await caveStripe("audit-un");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    await annulerReservation(cave.id, r.id, "Empêchement de la cave", "", b);
    s.payer("cs_test_1");
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("rembourse");
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("rembourse");
    const m = await mouvements(cave, r.id);
    expect(m.filter((x) => x.sens === "encaissement" && x.etat === "reussi")).toHaveLength(1);
    expect(m.filter((x) => x.sens === "remboursement")).toHaveLength(1);
    expect((await messages(cave, r.id)).filter((x) => x.type === "remboursement")).toHaveLength(1);
    expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(1);
    expect(totauxReleve(await lireReleve(cave.id, MOIS, b))).toEqual({ encaisse: 5000, rembourse: 5000, net: 0 });
  });

  it("n° 3 : deux visiteurs paient en retard au même instant pour les 2 dernières places : un seul est confirmé", async () => {
    const cave = await caveStripe("audit-trois-tard");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet", personnesMax: "2" });
    const r1 = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r1.jeton, ADRESSES, MAINTENANT, s.porte, b);
    // Le délai de r1 passe : ses places se libèrent, r2 les tient à son tour, puis son délai passe aussi.
    const passe = (id: string) => avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: new Date(MAINTENANT.getTime() - 60_000) }).where(eq(reservations.id, id)), b);
    await passe(r1.id);
    const r2 = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r2.jeton, ADRESSES, MAINTENANT, s.porte, b);
    await passe(r2.id);
    s.payer("cs_test_1");
    s.payer("cs_test_2");
    const issues = await Promise.all(["cs_test_1", "cs_test_2"].map((id) => confirmerPaiementStripe(cave.compte, id, MAINTENANT, s.porte, b)));
    expect(issues.map((i) => i.issue).sort()).toEqual(["payee", "rembourse"]);
    expect([await statut(cave, r1.id), await statut(cave, r2.id)].filter((x) => x === "confirmee")).toHaveLength(1);
  });

  it("n° 3 : deux réservations au même instant sur deux offres incompatibles (même salle) : une seule passe", async () => {
    const cave = await caveStripe("audit-trois-salle");
    const a = await offre(cave, { modePaiement: "aucun" });
    const c = await offre(cave, { modePaiement: "aucun", titre: "Visite de la cave" });
    await definirIncompatibles(cave.id, a, [c], b);
    const essais = await Promise.allSettled([reserver(cave, a), reserver(cave, c)]);
    expect(essais.filter((e) => e.status === "fulfilled")).toHaveLength(1);
  });

  it("n° 5 : annulée après paiement, remboursement en route : la liste ne dit plus « payé », comme la fiche", async () => {
    const cave = await caveStripe("audit-cinq");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);
    const paye = async () => (await chargerListe(cave.id, { filtre: "toutes" }, MAINTENANT, JOUR, b)).lignes.find((l) => l.id === r.id)!.payeCentimes;
    expect(await paye()).toBe(5000);
    await annulerReservation(cave.id, r.id, "Empêchement de la cave", "", b);
    expect(await paye()).toBe(0);
  });

  it("n° 6 : payée deux fois, le double rendu ; puis annulée : le remboursement vise le premier paiement, pas le double", async () => {
    const cave = await caveStripe("audit-six");
    const s = fauxStripe();
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
    s.payer("cs_test_1");
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("payee");
    // Une seconde page payée pour le même paiement (deux onglets) : l'argent en trop est rendu.
    await s.porte.creerSession(s.sessions.get("cs_test_1")!.demande);
    s.payer("cs_test_2");
    expect((await confirmerPaiementStripe(cave.compte, "cs_test_2", MAINTENANT, s.porte, b)).issue).toBe("rembourse");
    expect(await statut(cave, r.id)).toBe("confirmee");
    await executerRemboursements(cave.id, MAINTENANT, s.porte, b);
    await annulerReservation(cave.id, r.id, "Empêchement de la cave", "", b);
    await executerRemboursements(cave.id, MAINTENANT, s.porte, b);
    expect(s.remboursements.map((x) => [x.pi, x.montant])).toEqual([
      ["pi_cs_test_2", 5000],
      ["pi_cs_test_1", 5000],
    ]);
  });
});

it("vraie cave avec compte de test : retour et avis ignorés, remboursement retenu et journalisé", async () => {
  const cave = await caveStripe("ancien-test");
  const s = fauxStripe();
  const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
  await ouvrirPaiementStripe(cave, r.jeton, ADRESSES, MAINTENANT, s.porte, b);
  s.payer("cs_test_1");
  await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b);
  await annulerReservation(cave.id, r.id, "Fermeture", "", b);
  await avecCave(cave.id, tx => tx.update(caves).set({ demonstration: false }).where(eq(caves.id, cave.id)), b);
  expect(await caveDuCompte(cave.compte, b)).toBeNull();
  expect((await confirmerPaiementStripe(cave.compte, "cs_test_1", MAINTENANT, s.porte, b)).issue).toBe("inconnu");
  expect(await executerRemboursements(cave.id, MAINTENANT, s.porte, b)).toBe(0);
  expect(s.remboursements).toHaveLength(0);
  expect(await avecCave(cave.id, tx => tx.select().from(journal).where(eq(journal.action, "remboursement_retenu")), b)).toHaveLength(1);
});
