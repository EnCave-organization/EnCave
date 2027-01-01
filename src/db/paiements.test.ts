// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, demandes, messagesVisiteur, offreOptions, offres, paiements, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { annulerReservation, creerReservation, reservationsEntre, SaisieReservationRefusee } from "./reservations";
import { annulerParVisiteur, lireParJeton } from "./lien-personnel";
import { lireModule, reserverEnLigne, type DemandeEnLigne } from "./en-ligne";
import { apercuMessage, envoyerPourCave } from "./notifications";
import { confirmerPaiement, libererPaiementsExpires, lirePaiementVisiteur, lireReleve, rembourserManuellement } from "./paiements";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { signerFormulaire } from "@/domaine/module/regles";
import { configEnvoi, montantVisiteur } from "@/domaine/notifications/regles";
import { ajouterJours, dateLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { MESSAGES_PAIEMENT, totauxReleve } from "@/domaine/paiement/regles";
import type { Email } from "@/connecteurs/brevo/client";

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
const restantes = async (cave: Cave, offreId: string) =>
  (await lireModule(cave, "fr", MAINTENANT, { offreId, mois: JOUR.slice(0, 7) }, b)).jours.find((j) => j.date === JOUR)?.creneaux[0].restantes;

async function refus(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) return e.message;
    throw e;
  }
  throw new Error("accepté à tort");
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(async () => fermer());

it("une offre prête dans une cave privée ne peut pas recevoir de réservation publique", async () => {
  const cave = await nouvelleCave("privee", false);
  const o = await offre(cave, {});
  for (const validation of ["en_attente", "refusee"] as const) {
    expect(await reserverEnLigne({ ...cave, validation }, demande(o), ctx(), b)).toEqual({ ok: false, refus: "indisponible" });
  }
});

it.each(["acompte", "complet"])("vraie cave sans Stripe : %s devient sur place, sans encaissement", async (modePaiement) => {
  const cave = await nouvelleCave("place-" + modePaiement, false);
  const o = await offre(cave, { modePaiement, acomptePourcent: "30" });
  const r = await reserver(cave, o);
  expect(r.issue).toBe("confirmee");
  expect(await mouvements(cave, r.id)).toEqual([]);
  expect((await lireModule(cave, "fr", MAINTENANT, {}, b)).offres[0].modePaiement).toBe("sur_place");
});

it("une vraie cave ne rembourse pas fictivement une ancienne simulation", async () => {
  const cave = await nouvelleCave("ancien-recu");
  const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
  await confirmerPaiement(cave, r.jeton, "twint", MAINTENANT, b);
  await expect(rembourserManuellement({ ...cave, demonstration: false }, r.id, 100, "", MAINTENANT, b)).rejects.toThrow(SaisieReservationRefusee);
  expect(await mouvements(cave, r.id)).toHaveLength(1);
  await avecCave(cave.id, tx => tx.update(caves).set({ demonstration: false }).where(eq(caves.id, cave.id)), b);
  expect(await lireReleve(cave.id, MOIS, b)).toEqual([]);
});

it("une ancienne simulation ne peut pas être encaissée par une vraie cave", async () => {
  const cave = await nouvelleCave("ancienne-simulation");
  const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
  await expect(confirmerPaiement({ ...cave, demonstration: false }, r.jeton, "twint", MAINTENANT, b)).rejects.toThrow(SaisieReservationRefusee);
  expect(await messages(cave, r.id)).toEqual([]);
});

describe("E8.1, E8.2, E8.5 — payer en ligne", () => {
  it("paiement complet : places tenues pendant le paiement, rien d'annoncé avant ; payé par TWINT, confirmée avec le reçu ; au relevé", async () => {
    const cave = await nouvelleCave("pay-complet");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o, { langue: "de", email: "katrin.pay@example.com" });
    expect(r.issue).toBe("paiement");
    expect(await statut(cave, r.id)).toBe("a_payer");
    expect(await restantes(cave, o)).toBe(4);
    expect((await mouvements(cave, r.id)).map((m) => [m.sens, m.etat, m.montantCentimes, m.fournisseur])).toEqual([["encaissement", "en_attente", 5000, "simulation"]]);
    expect(await messages(cave, r.id)).toEqual([]);
    expect(await lirePaiementVisiteur(cave, r.jeton, MAINTENANT, b)).toMatchObject({ etat: "a_payer", aPayerCentimes: 5000, totalCentimes: 5000 });

    expect(await confirmerPaiement(cave, r.jeton, "twint", MAINTENANT, b)).toBe("payee");
    expect(await confirmerPaiement(cave, r.jeton, "twint", MAINTENANT, b)).toBe("payee");
    expect(await statut(cave, r.id)).toBe("confirmee");
    expect((await mouvements(cave, r.id)).map((m) => [m.etat, m.moyen])).toEqual([["reussi", "twint"]]);

    const envoyes: Email[] = [];
    const config = configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test", EMAILS_ADRESSES_TEST: "katrin.pay@example.com" });
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config, adresse: "https://encave.test", envoyer: async (e) => (envoyes.push(e), { id: "x" }) }, b);
    expect(envoyes.find((e) => e.a.email === "katrin.pay@example.com")?.texte).toContain("50 CHF online bezahlt (TWINT)");
    const lignes = await lireReleve(cave.id, MOIS, b);
    expect(lignes.map((l) => [l.sens, l.montantCentimes, l.moyen])).toEqual([["encaissement", 5000, "twint"]]);

    const autre = await nouvelleCave("pay-autre");
    expect(await refus(confirmerPaiement(autre, r.jeton, "carte", MAINTENANT, b))).toBe(MESSAGES_PAIEMENT.introuvable);
    expect(await lireReleve(autre.id, MOIS, b)).toEqual([]);
  });

  it("acompte : arrondi au franc, le reste sur place ; annulé par le visiteur dans le délai, remboursé sans la cave", async () => {
    const cave = await nouvelleCave("pay-acompte");
    const o = await offre(cave, { modePaiement: "acompte", acomptePourcent: "30" });
    const r = await reserver(cave, o, { adultes: 3 });
    expect((await mouvements(cave, r.id))[0].montantCentimes).toBe(2300);
    await confirmerPaiement(cave, r.jeton, "carte", MAINTENANT, b);
    await annulerParVisiteur(cave, r.jeton, MAINTENANT, b);
    expect((await mouvements(cave, r.id)).map((m) => [m.sens, m.etat, m.montantCentimes])).toEqual([
      ["encaissement", "reussi", 2300],
      ["remboursement", "reussi", 2300],
    ]);
    const annulation = (await messages(cave, r.id)).find((m) => m.type === "annulation")!;
    expect(annulation.details).toMatchObject({ rembourseCentimes: 2300 });
    expect(totauxReleve(await lireReleve(cave.id, MOIS, b))).toEqual({ encaisse: 2300, rembourse: 2300, net: 0 });
  });

  it("délai dépassé : les places ne sont plus tenues ; si le créneau s'est rempli, rien n'est débité et la réservation tombe", async () => {
    const cave = await nouvelleCave("pay-expire");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: new Date(Date.now() - 60_000) }).where(eq(reservations.id, r.id)), b);
    expect(await restantes(cave, o)).toBe(6);
    await creerReservation(cave, { offreId: o, date: JOUR, heure: "10:00", adultes: 6, enfants: 0, nom: "Groupe", contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false }, MAINTENANT, b);
    expect(await confirmerPaiement(cave, r.jeton, "twint", new Date(), b)).toBe("expiree");
    expect(await statut(cave, r.id)).toBe("annulee_visiteur");
    expect((await mouvements(cave, r.id)).map((m) => m.etat)).toEqual(["annule"]);
  });

  it("délai dépassé mais la place est encore libre : le paiement est accepté et la réservation confirmée", async () => {
    const cave = await nouvelleCave("pay-retard");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: new Date(Date.now() - 60_000) }).where(eq(reservations.id, r.id)), b);
    expect(await confirmerPaiement(cave, r.jeton, "carte", new Date(), b)).toBe("payee");
    expect(await statut(cave, r.id)).toBe("confirmee");
  });

  it("la cave annule un paiement jamais fait : places rendues, aucun message au visiteur, qui n'a jamais été confirmé", async () => {
    const cave = await nouvelleCave("pay-abandon");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await annulerReservation(cave.id, r.id, "Mauvais temps", "", b);
    expect(await statut(cave, r.id)).toBe("annulee_cave");
    expect(await messages(cave, r.id)).toEqual([]);
    expect((await mouvements(cave, r.id)).map((m) => m.etat)).toEqual(["annule"]);
  });

  it("un paiement abandonné n'est plus une visite pour l'assistant, sans attendre la tâche du soir", async () => {
    const cave = await nouvelleCave("pay-abandon-ia");
    const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
    const vues = async () => (await reservationsEntre(cave.id, {}, b)).map((x) => x.id);
    const tenue = (quand: Date) => avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: quand }).where(eq(reservations.id, r.id)), b);
    await tenue(new Date(Date.now() + 60_000));
    expect(await vues()).toEqual([r.id]);
    await tenue(new Date(Date.now() - 60_000));
    expect(await vues()).toEqual([]);
    expect((await reservationsEntre(cave.id, { annulees: true }, b)).map((x) => x.id)).toEqual([r.id]);
  });

  it("la tâche du soir rend les places des paiements jamais faits", async () => {
    const cave = await nouvelleCave("pay-soir");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    // Audit n° 2 : la page Stripe reste ouverte 31 minutes ; avant qu'elle ferme, le visiteur peut encore payer.
    expect(await libererPaiementsExpires(cave, new Date(Date.now() + 16 * 60_000), b)).toBe(0);
    expect(await statut(cave, r.id)).toBe("a_payer");
    expect(await libererPaiementsExpires(cave, new Date(Date.now() + 47 * 60_000), b)).toBe(1);
    expect(await statut(cave, r.id)).toBe("annulee_visiteur");
    expect(await libererPaiementsExpires(cave, new Date(Date.now() + 48 * 60_000), b)).toBe(0);
  });
});

describe("E8.3 et E8.4 — rembourser", () => {
  it("la cave rembourse une partie, jamais plus que payé ; puis annule : le reste revient, intégralement", async () => {
    const cave = await nouvelleCave("pay-rembourser");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await confirmerPaiement(cave, r.jeton, "carte", MAINTENANT, b);
    await rembourserManuellement(cave, r.id, 1000, "Geste commercial", MAINTENANT, b);
    expect(await refus(rembourserManuellement(cave, r.id, 4001, "", MAINTENANT, b))).toBe(MESSAGES_PAIEMENT.montant);
    expect((await messages(cave, r.id)).map((m) => m.type)).toContain("remboursement");
    await annulerReservation(cave.id, r.id, "Mauvais temps", "", b);
    const ms = await mouvements(cave, r.id);
    expect(ms.filter((m) => m.sens === "remboursement").map((m) => m.montantCentimes)).toEqual([1000, 4000]);
    expect(await refus(rembourserManuellement(cave, r.id, 100, "", MAINTENANT, b))).toBe(MESSAGES_PAIEMENT.rien);
  });

  // Le réseau coupe après l'écriture : la cave renvoie le même geste, ou un collègue l'a fait depuis un autre écran.
  it("un écran d'avant le premier remboursement n'en fait pas un second", async () => {
    const cave = await nouvelleCave("pay-deux-fois");
    const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
    await confirmerPaiement(cave, r.jeton, "carte", MAINTENANT, b);
    const rendre = (montant: number, affiche: number) => rembourserManuellement(cave, r.id, montant, "Geste", MAINTENANT, b, affiche);
    const rendus = async () => (await mouvements(cave, r.id)).filter((m) => m.sens === "remboursement").map((m) => m.montantCentimes);
    const deuxFois = await Promise.allSettled([rendre(1000, 5000), rendre(1000, 5000)]);
    expect(deuxFois.map((e) => e.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await refus(rendre(1000, 5000))).toBe(MESSAGES_PAIEMENT.change);
    // Une page ouverte avant cette version n'envoie pas le montant : refusée aussi.
    expect(await refus(rendre(1000, NaN))).toBe(MESSAGES_PAIEMENT.change);
    expect(await rendus()).toEqual([1000]);
    // La fiche à jour : un second geste, voulu, passe. Tout rendu, l'écran d'avant le dit encore.
    await rendre(4000, 4000);
    expect(await rendus()).toEqual([1000, 4000]);
    expect(await refus(rendre(4000, 4000))).toBe(MESSAGES_PAIEMENT.change);
  });

  it("après un geste commercial, ni le lien du visiteur ni ses messages ne réclament de solde", async () => {
    const cave = await nouvelleCave("pay-geste");
    const o = await offre(cave, { modePaiement: "complet" });
    const r = await reserver(cave, o);
    await confirmerPaiement(cave, r.jeton, "carte", MAINTENANT, b);
    const lu = async () => {
      const v = (await lireParJeton(cave, r.jeton, MAINTENANT, b))!;
      const m = (await messages(cave, r.id)).find((x) => x.type === "confirmation")!;
      return { lien: montantVisiteur(v.montantCentimes, v.paye, "fr"), message: (await apercuMessage(cave, m.id, b))!.texte };
    };
    await rembourserManuellement(cave, r.id, 1000, "Geste commercial", MAINTENANT, b);
    const partiel = await lu();
    expect(partiel.lien).toMatch(/^40 CHF payés en ligne \([^)]+\)$/);
    expect(partiel.message).toContain(partiel.lien);
    expect(partiel.message).not.toContain("sur place");
    await rembourserManuellement(cave, r.id, 4000, "Tout rendu", MAINTENANT, b);
    const tout = await lu();
    expect(tout.lien).toBe("50 CHF");
    expect(tout.message).not.toContain("sur place");
  });

  it("sur place : rien en ligne, la réservation est confirmée tout de suite", async () => {
    const cave = await nouvelleCave("pay-surplace");
    const o = await offre(cave, {});
    const r = await reserver(cave, o);
    expect(r.issue).toBe("confirmee");
    expect(await mouvements(cave, r.id)).toEqual([]);
  });
});

it("un double envoi payant rattache la demande une fois et garde la page de paiement", async () => {
  const cave = await nouvelleCave("demande-payante");
  const offreId = await offre(cave, { modePaiement: "complet" });
  const d = demande(offreId, { cleSoumission: crypto.randomUUID() });
  await avecCave(cave.id, (tx) => tx.insert(demandes).values({
    caveId: cave.id, offreId, expediteurContact: d.email, canal: "email", etat: "envoyee", langue: "fr", texte: "Pour deux",
  }), b);
  const envoyer = () => reserverEnLigne(cave, d, ctx(), b);
  const [a, z] = await Promise.all([envoyer(), envoyer()]);
  expect(z).toEqual(a);
  if (!a.ok || !a.jeton || a.issue !== "paiement") throw new Error("Paiement attendu");
  expect(await confirmerPaiement(cave, a.jeton, "twint", MAINTENANT, b)).toBe("payee");
  expect(await envoyer()).toEqual(a);
  const [r] = await avecCave(cave.id, (tx) => tx.select().from(reservations), b);
  expect(await avecCave(cave.id, (tx) => tx.select().from(demandes), b)).toMatchObject([{ etat: "inscrite", reservationId: r.id }]);
  expect(await mouvements(cave, r.id)).toHaveLength(1);
});

it.each([0, 1])("rembourse selon le délai initial à la limite + %i ms", async (ecart) => {
  const cave = await nouvelleCave("limite-" + ecart);
  const o = await offre(cave, { modePaiement: "complet" });
  const r = await reserver(cave, o);
  await confirmerPaiement(cave, r.jeton, "twint", MAINTENANT, b);
  await avecCave(cave.id, (tx) => tx.update(offres).set({ annulationGratuiteHeures: ecart ? 0 : 48 }).where(eq(offres.id, o)), b);
  const maintenant = new Date(instantDepuis(JOUR, "10:00")!.getTime() - 24 * 3_600_000 + ecart);
  if (ecart) {
    await expect(annulerParVisiteur(cave, r.jeton, maintenant, b)).rejects.toThrow(SaisieReservationRefusee);
    await annulerReservation(cave.id, r.id, "À la demande du visiteur", "", b, maintenant);
  } else {
    await annulerParVisiteur(cave, r.jeton, maintenant, b);
  }
  expect((await mouvements(cave, r.id)).filter((m) => m.sens === "remboursement").map((m) => m.montantCentimes)).toEqual(ecart ? [] : [5000]);
});

it("un paiement abandonné rend la demande disponible pour la prochaine réservation", async () => {
  const cave = await nouvelleCave("abandon");
  const offreId = await offre(cave, { modePaiement: "complet" });
  const email = "retour@example.com";
  await avecCave(cave.id, (tx) => tx.insert(demandes).values({
    caveId: cave.id, offreId, expediteurContact: email, canal: "email", etat: "envoyee", langue: "fr", texte: "Pour deux",
  }), b);
  const lire = () => avecCave(cave.id, (tx) => tx.select().from(demandes), b);
  const a = await reserver(cave, offreId, { email });
  expect(await lire()).toMatchObject([{ etat: "inscrite", reservationId: a.id }]);
  expect(await libererPaiementsExpires(cave, new Date(+MAINTENANT + 60 * 60_000), b)).toBe(1);
  expect(await lire()).toMatchObject([{ etat: "envoyee", reservationId: null }]);
  const z = await reserver(cave, offreId, { email });
  expect(await lire()).toMatchObject([{ etat: "inscrite", reservationId: z.id }]);
});

describe("Le délai est passé, le visiteur revient en arrière et renvoie le même formulaire", () => {
  const plusTard = () => ({ ...ctx(), maintenant: new Date(+MAINTENANT + 20 * 60_000) });
  const toutes = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(reservations), b);

  it("il reste de la place : la même réservation tient à nouveau 15 minutes, et une seule se paie", async () => {
    const cave = await nouvelleCave("pay-reprise");
    const d = demande(await offre(cave, { modePaiement: "complet" }));
    const a = await reserverEnLigne(cave, d, ctx(), b);
    const c = plusTard();
    expect(await reserverEnLigne(cave, d, c, b)).toEqual(a);
    if (!a.ok || !a.jeton) throw new Error("refusé");
    const lignes = await toutes(cave);
    expect(lignes).toHaveLength(1);
    expect(lignes[0].tenueJusquAu).toEqual(new Date(+c.maintenant + 15 * 60_000));
    expect((await lirePaiementVisiteur(cave, a.jeton, c.maintenant, b))!.etat).toBe("a_payer");
    expect(await mouvements(cave, lignes[0].id)).toMatchObject([{ etat: "en_attente", creeLe: c.maintenant }]);
  });

  it("le créneau s'est rempli : refus, sans rien reprendre", async () => {
    const cave = await nouvelleCave("pay-reprise-plein");
    const o = await offre(cave, { modePaiement: "complet" });
    const d = demande(o);
    await reserverEnLigne(cave, d, ctx(), b);
    const c = plusTard();
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ tenueJusquAu: new Date(Date.now() - 60_000) }), b);
    await creerReservation(cave, { offreId: o, date: JOUR, heure: "10:00", adultes: 6, enfants: 0, nom: "Groupe", contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false }, MAINTENANT, b);
    expect(await reserverEnLigne(cave, d, c, b)).toEqual({ ok: false, refus: "places" });
    expect((await toutes(cave)).filter((r) => r.statut === "a_payer").every((r) => r.tenueJusquAu! < new Date())).toBe(true);
  });

  it("la tâche du soir a rendu les places : une nouvelle réservation, avec son propre paiement", async () => {
    const cave = await nouvelleCave("pay-reprise-soir");
    const d = demande(await offre(cave, { modePaiement: "complet" }));
    const a = await reserverEnLigne(cave, d, ctx(), b);
    await libererPaiementsExpires(cave, new Date(+MAINTENANT + 60 * 60_000), b);
    const z = await reserverEnLigne(cave, d, plusTard(), b);
    expect(z).toMatchObject({ ok: true, issue: "paiement" });
    expect(z).not.toEqual(a);
    expect((await toutes(cave)).map((r) => r.statut).sort()).toEqual(["a_payer", "annulee_visiteur"]);
  });

  it.each([
    ["prix", { prixCentimes: 3000 }, { statut: "a_payer", montantCentimes: 6000 }],
    ["paiement sur place", { modePaiement: "sur_place" as const }, { statut: "confirmee", montantCentimes: 5000 }],
  ])("la cave a changé entre-temps (%s) : l'ancienne tombe, le visiteur relit sa page, puis réserve aux conditions du jour", async (nom, change, attendu) => {
    const cave = await nouvelleCave(`pay-reprise-${nom.replaceAll(" ", "-")}`);
    const o = await offre(cave, { modePaiement: "complet" });
    const d = demande(o);
    await reserverEnLigne(cave, d, ctx(), b);
    await avecCave(cave.id, (tx) => tx.update(offres).set(change).where(eq(offres.id, o)), b);
    expect(await reserverEnLigne(cave, d, plusTard(), b)).toEqual({ ok: false, refus: "conditions" });
    expect((await toutes(cave)).map((r) => r.statut)).toEqual(["annulee_visiteur"]);
    expect(await reserverEnLigne(cave, d, plusTard(), b)).toMatchObject({ ok: true });
    expect((await toutes(cave)).find((r) => r.statut !== "annulee_visiteur")).toMatchObject(attendu);
  });

  it("la cave a enregistré son offre entre-temps : l'option choisie reste ; retirée ou plus chère, le visiteur relit sa page", async () => {
    const cave = await nouvelleCave("pay-reprise-option");
    const o = await offre(cave, { modePaiement: "complet" });
    // Un enregistrement recrée les options : même nom et même prix, autre identifiant.
    const planchette = async (prixCentimes: number) => {
      await avecCave(cave.id, (tx) => tx.delete(offreOptions).where(eq(offreOptions.offreId, o)), b);
      const [x] = await avecCave(cave.id, (tx) => tx.insert(offreOptions).values({ caveId: cave.id, offreId: o, nom: "Planchette", prixCentimes, position: 0 }).returning(), b);
      return x.id;
    };
    const d = demande(o, { options: [{ optionId: await planchette(2000), quantite: 2 }] });
    const a = await reserverEnLigne(cave, d, ctx(), b);
    await planchette(2000);
    expect(await reserverEnLigne(cave, d, plusTard(), b)).toEqual(a);
    expect(await toutes(cave)).toMatchObject([{ statut: "a_payer", montantCentimes: 9000 }]);
    await planchette(2500);
    expect(await reserverEnLigne(cave, d, { ...ctx(), maintenant: new Date(+MAINTENANT + 40 * 60_000) }, b)).toEqual({ ok: false, refus: "conditions" });
    expect(await toutes(cave)).toMatchObject([{ statut: "annulee_visiteur" }]);
  });

  it("une option demandée n'existe plus : refus, rien n'est écrit sans elle", async () => {
    const cave = await nouvelleCave("pay-option-disparue");
    const o = await offre(cave, { modePaiement: "complet" });
    const inconnue = "00000000-0000-4000-8000-000000000001";
    expect(await reserverEnLigne(cave, demande(o, { options: [{ optionId: inconnue, quantite: 2 }] }), ctx(), b)).toEqual({ ok: false, refus: "conditions" });
    expect(await toutes(cave)).toEqual([]);
    expect(await reserverEnLigne(cave, demande(o, { options: [{ optionId: inconnue, quantite: 0 }] }), ctx(), b)).toMatchObject({ ok: true });
  });

  it("repris pendant la tâche du soir, qui l'avait déjà choisie : elle ne l'annule pas", async () => {
    const cave = await nouvelleCave("pay-reprise-course");
    const r = await reserver(cave, await offre(cave, { modePaiement: "complet" }));
    const soir = new Date(+MAINTENANT + 60 * 60_000);
    let tache!: Promise<number>;
    await avecCave(cave.id, async (tx) => {
      await tx.update(reservations).set({ tenueJusquAu: new Date(+soir + 15 * 60_000) }).where(eq(reservations.id, r.id));
      tache = libererPaiementsExpires(cave, soir, b);
      // La tâche a lu l'ancienne échéance et attend le verrou.
      for (let i = 0; i < 100; i++) {
        const { rows } = await b.execute(sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`);
        if (rows.length) return;
        await new Promise((fin) => setTimeout(fin, 20));
      }
      throw new Error("la tâche du soir n'attend pas");
    }, b);
    expect(await tache).toBe(0);
    expect(await statut(cave, r.id)).toBe("a_payer");
  });
});
