// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { and, asc, eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { liberer } from "./paiements";
import { caves, demandes, journal, offres, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { creerReservation, reservationsEntre } from "./reservations";
import { reserverEnLigne } from "./en-ligne";
import type { Bilan } from "./soir";
import {
  classerDemande,
  rouvrirDemande,
  compterDemandes,
  expedierReponses,
  inscrireDepuisDemande,
  inscrireSaisie,
  lireDemande,
  listerDemandes,
  noterQuestion,
  placesEntre,
  preparerReponse,
  recevoirDemande,
  reglerAssistant,
  reprendreReponses,
  validerReponse,
  type Entrant,
} from "./demandes";
import { empreinteReponse } from "@/domaine/caves/empreinte";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { AnalyseImpossible, type Analyse, type Analyseur } from "@/domaine/demandes/analyse";
import { signerFormulaire } from "@/domaine/module/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
let degustation: string;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const SAMEDI = "2026-12-05";

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48, email: `${slug}@example.com`,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offre(cave: Cave, m: Record<string, unknown> = {}) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "Cinq vins", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "6", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "4", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [], ...m,
  });
  const id = await creerOffre(cave, s, b);
  expect(await publierOffre(cave, id, ["de"], b)).toEqual({ ok: true });
  return id;
}

const analyse = (m: Partial<Analyse> = {}): Analyse => ({
  categorie: "reservation", langue: "fr", nom: "Anna Müller", offreId: degustation, date: SAMEDI, heure: "15:00",
  adultes: 2, enfants: 0, remarques: "", enFrancais: "", doutes: [], ...m,
});
const lecteur = (a: Partial<Analyse> = {}): Analyseur => async () => analyse(a);
let n = 0;
const entrant = (m: Partial<Entrant> = {}): Entrant => ({
  canal: "email", expediteurNom: "Anna Müller", expediteurContact: `anna${++n}@example.com`, sujet: "Dégustation samedi",
  texte: "Bonjour, pouvons-nous venir samedi à 15h à deux ?", ...m,
});
const recevoir = (cave: Cave, a: Partial<Analyse> = {}, e: Partial<Entrant> = {}) =>
  recevoirDemande(cave, entrant(e), { analyseur: lecteur(a), source: "recue", maintenant: MAINTENANT, b });
const recharger = async (cave: Cave) => (await trouverCave(cave.slug, b))!;

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("assistant-a");
  caveB = await nouvelleCave("assistant-b");
  degustation = await offre(caveA);
  await ajouterHoraires(caveA.id, degustation, [6], "10:00", b);
  await ajouterHoraires(caveA.id, degustation, [6], "15:00", b);
});
afterAll(() => fermer());

it("S2 — la boîte compte aussi les réservations qui attendent la cave, sans celles d'une autre cave", async () => {
  const cave = await nouvelleCave("assistant-attente");
  const o = await offre(cave);
  await ajouterHoraires(cave.id, o, [6], "10:00", b);
  const r = await creerReservation(cave, { offreId: o, date: SAMEDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Anna", contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false }, MAINTENANT, b);
  expect((await listerDemandes(cave.id, "traiter", MAINTENANT, b)).reservations).toBe(0);
  await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "demandee" }).where(eq(reservations.id, r.id)), b);
  expect(await listerDemandes(cave.id, "traiter", MAINTENANT, b)).toMatchObject({ aTraiter: 0, reservations: 1 });
  expect((await listerDemandes(caveB.id, "traiter", MAINTENANT, b)).reservations).toBe(0);
});

/* Relecture de la PR 253 : la réponse disait 50 CHF, le prix de l'offre a changé, « Inscrire » notait le nouveau total en silence. */
it("prix changé depuis la réponse : la fiche garde le total annoncé, et un total que l'écran ne montrait pas n'est pas inscrit", async () => {
  const cave = await nouvelleCave("prix-annonce");
  const o = await offre(cave);
  await ajouterHoraires(cave.id, o, [6], "15:00", b);
  await reglerAssistant(cave.id, { actif: true, automatique: false }, b);
  const c = (await trouverCave("prix-annonce", b))!;
  const recue = await recevoirDemande(c, { canal: "email", expediteurNom: "Anna", expediteurContact: "anna.prix@example.com", sujet: "", texte: "Samedi à 15 h ?" }, { analyseur: async () => analyse({ offreId: o }), maintenant: MAINTENANT, b, source: "collee" });
  if (recue.ignoree) throw new Error("ignorée");
  const avant = (await lireDemande(c.id, recue.id, b))!;
  expect(avant).toMatchObject({ montantAnnonceCentimes: 5000, montantDuJour: 5000 });
  await validerReponse(c, recue.id, avant.reponse!, "Sam", { maintenant: MAINTENANT, b });
  await avecCave(c.id, (tx) => tx.update(offres).set({ prixCentimes: 4000 }).where(eq(offres.id, o)), b);
  expect(await lireDemande(c.id, recue.id, b)).toMatchObject({ montantAnnonceCentimes: 5000, montantDuJour: 8000 });
  const inscrire = (montantAffiche: number) => inscrireDepuisDemande(c, recue.id, { date: SAMEDI, heure: "15:00", montantAffiche }, MAINTENANT, b);
  await expect(inscrire(5000)).rejects.toThrow(/prix de cette offre vient de changer/);
  expect((await lireDemande(c.id, recue.id, b))!.etat).toBe("envoyee");
  const { reservationId } = await inscrire(8000);
  const [r] = await avecCave(c.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, reservationId)), b);
  expect(r.montantCentimes).toBe(8000);
});

describe("la cave inscrit elle-même la réservation d'une demande", () => {
  const saisie = (m = {}) => ({ offreId: degustation, date: "2026-12-19", heure: "10:00", adultes: 2, enfants: 0, nom: "Groupe Rey", contact: "rey.groupe@example.com", langue: "fr", canal: "email", remarques: "", options: [], forcer: false, cleSoumission: crypto.randomUUID(), ...m });
  const groupe = async () => (await recevoir(caveA, { categorie: "groupe", adultes: 30 })) as { id: string };
  const annuler = (id: string) => avecCave(caveA.id, (tx) => tx.update(reservations).set({ statut: "annulee_cave" }).where(eq(reservations.id, id)), b);

  it.each([false, true])("la demande est réglée avec elle, même après une réponse écrite (%s), et un double envoi n'en fait qu'une", async (repondue) => {
    const { id } = await groupe();
    expect((await lireDemande(caveA.id, id, b))!.etat).toBe("a_chiffrer");
    if (repondue) expect((await validerReponse(caveA, id, "Je te dis demain.", "Claire", { maintenant: MAINTENANT, b })).etat).toBe("repondue");
    const s = saisie();
    const r = await inscrireSaisie(caveA, id, s, MAINTENANT, "", b);
    expect(await inscrireSaisie(caveA, id, s, MAINTENANT, "", b)).toMatchObject({ id: r.id, deja: true });
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "inscrite", reservationId: r.id, reservationNumero: r.numero });
  });

  it("deux collègues sur la même demande : le second voit la réservation du premier avant d'en noter une deuxième", async () => {
    const { id } = await groupe();
    const s = saisie({ date: "2026-12-26" });
    const premiere = await inscrireSaisie(caveA, id, s, MAINTENANT, "", b);
    const autre = saisie({ date: "2026-12-26", heure: "15:00", nom: "M. Rey" });
    const refus = inscrireSaisie(caveA, id, autre, MAINTENANT, "", b);
    await expect(refus).rejects.toThrow(/déjà sa réservation : Groupe Rey, Samedi 26 décembre, 10:00/);
    await expect(refus).rejects.toMatchObject({ reservationId: premiere.id });
    // Un groupe se répartit parfois sur deux heures (D-199) : avertie, la cave inscrit quand même.
    const seconde = await inscrireSaisie(caveA, id, autre, MAINTENANT, premiere.id, b);
    expect(seconde.id).not.toBe(premiere.id);
    // La réponse s'est perdue : le même envoi, renvoyé, rend sa réservation sans rien demander.
    expect(await inscrireSaisie(caveA, id, autre, MAINTENANT, "", b)).toMatchObject({ id: seconde.id, deja: true });
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reservationId: premiere.id });
  });

  it("les deux au même instant : une seule réservation", async () => {
    const { id } = await groupe();
    const envois = await Promise.allSettled(["10:00", "15:00"].map((heure) => inscrireSaisie(caveA, id, saisie({ date: "2027-01-09", heure }), MAINTENANT, "", b)));
    expect(envois.map((e) => e.status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("la première réservation a été annulée : la demande en reçoit une autre sans question", async () => {
    const { id } = await groupe();
    const r = await inscrireSaisie(caveA, id, saisie({ date: "2027-01-16" }), MAINTENANT, "", b);
    await annuler(r.id);
    const autre = await inscrireSaisie(caveA, id, saisie({ date: "2027-01-16", heure: "15:00" }), MAINTENANT, "", b);
    expect(autre.id).not.toBe(r.id);
    // La demande suit la nouvelle : un troisième écran resté ouvert est averti.
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "inscrite", reservationId: autre.id });
    await expect(inscrireSaisie(caveA, id, saisie({ date: "2027-01-16" }), MAINTENANT, "", b)).rejects.toMatchObject({ reservationId: autre.id });
  });

  // Relecture de la PR 258 : la demande restait liée à l'annulée, et un écran resté ouvert en inscrivait une autre sans avertir.
  it("la réservation montrée est annulée pendant la saisie : la demande suit la nouvelle", async () => {
    const { id } = await groupe();
    const date = "2027-01-23";
    const premiere = await inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b);
    await annuler(premiere.id);
    // Le formulaire averti porte encore la réservation qu'il montrait.
    const bonne = await inscrireSaisie(caveA, id, saisie({ date, heure: "15:00" }), MAINTENANT, premiere.id, b);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reservationId: bonne.id, reservationNumero: bonne.numero });
    await expect(inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, premiere.id, b)).rejects.toMatchObject({ reservationId: bonne.id });
  });

  it("une deuxième notée exprès, puis la première annulée : la demande montre la deuxième, et un écran resté ouvert est averti", async () => {
    const { id } = await groupe();
    const date = "2027-01-30";
    const premiere = await inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b);
    const seconde = await inscrireSaisie(caveA, id, saisie({ date, heure: "15:00" }), MAINTENANT, premiere.id, b);
    await annuler(premiere.id);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reservationId: seconde.id, reservationNumero: seconde.numero });
    await expect(inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b)).rejects.toMatchObject({ reservationId: seconde.id });
    await annuler(seconde.id);
    const derniere = await inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reservationId: derniere.id });
  });

  it("la première jamais payée, la deuxième tient : ni la saisie ni « Inscrire » n'en ajoutent une troisième", async () => {
    const { id } = await groupe();
    const date = "2027-02-06";
    const premiere = await inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b);
    const seconde = await inscrireSaisie(caveA, id, saisie({ date, heure: "15:00" }), MAINTENANT, premiere.id, b);
    await avecCave(caveA.id, async (tx) => {
      await tx.update(reservations).set({ statut: "a_payer" }).where(eq(reservations.id, premiere.id));
      expect(await liberer(tx, caveA.id, premiere.id, MAINTENANT)).toBe(true);
    }, b);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "envoyee", reservationId: null });
    await expect(inscrireSaisie(caveA, id, saisie({ date }), MAINTENANT, "", b)).rejects.toMatchObject({ reservationId: seconde.id });
    expect(await inscrireDepuisDemande(caveA, id, { date, heure: "10:00" }, MAINTENANT, b)).toEqual({ reservationId: seconde.id });
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "inscrite", reservationId: seconde.id });
  });

  it("une saisie refusée laisse la demande telle quelle ; la demande d'une autre cave n'est pas touchée", async () => {
    const { id } = await groupe();
    await expect(inscrireSaisie(caveA, id, saisie({ adultes: 400 }), MAINTENANT, "", b)).rejects.toThrow();
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "a_chiffrer", reservationId: null });
    const ailleurs = await offre(caveB);
    await ajouterHoraires(caveB.id, ailleurs, [6], "10:00", b);
    await inscrireSaisie(caveB, id, saisie({ offreId: ailleurs }), MAINTENANT, "", b);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "a_chiffrer", reservationId: null });
  });
});

describe("un message collé, renvoyé après une coupure (D-198)", () => {
  it("le même : une seule demande, et l'IA ne le relit pas ; changé depuis : rien n'est ajouté, et c'est dit", async () => {
    let lectures = 0;
    const analyseur = async () => (lectures++, analyse());
    const coller = (e: Partial<Entrant>) => recevoirDemande(caveA, entrant({ cle, expediteurContact: "anna.coupure@example.com", ...e }), { analyseur, source: "collee", maintenant: MAINTENANT, b });
    const cle = crypto.randomUUID();
    const n = async () => (await listerDemandes(caveA.id, "traiter", MAINTENANT, b)).liste.length;
    const avant = await n();
    expect(await coller({})).toMatchObject({ id: cle });
    expect(await coller({})).toEqual({ ignoree: false, id: cle, etat: "brouillon", envoiAuto: false });
    expect(await coller({ texte: "Finalement dimanche." })).toMatchObject({ id: cle, autreTexte: true });
    expect(lectures).toBe(1);
    expect(await n()).toBe(avant + 1);
  });

  it("les deux envois en même temps : une seule demande", async () => {
    const cle = crypto.randomUUID();
    const coller = () => recevoirDemande(caveA, entrant({ cle }), { analyseur: async () => analyse(), source: "collee", maintenant: MAINTENANT, b });
    const recues = await Promise.all([coller(), coller()]);
    for (const r of recues) expect(r).toMatchObject({ ignoree: false, id: cle });
  });
});

describe("E6.2 à E6.4 — recevoir une demande", () => {
  it("une demande claire devient un brouillon de réponse, avec le créneau et le lien", async () => {
    const r = await recevoir(caveA);
    expect(r).toMatchObject({ ignoree: false, etat: "brouillon", envoiAuto: false });
    const d = (await lireDemande(caveA.id, (r as { id: string }).id, b))!;
    expect(d.reponse).toContain("15:00");
    expect(d.reponse).toContain(`/r/assistant-a?lang=fr&offre=${degustation}`);
    expect(d.creneauxProposes).toEqual([expect.objectContaining({ date: SAMEDI, heure: "15:00" })]);
    expect(d.offreTitre).toBe("Dégustation");
  });

  it("un message sans rapport n'est pas gardé, seulement compté pour la semaine", async () => {
    const avant = await listerDemandes(caveA.id, "traiter", MAINTENANT, b);
    expect(await recevoir(caveA, { categorie: "hors_sujet" })).toEqual({ ignoree: true });
    await recevoir(caveA, { categorie: "hors_sujet" });
    const apres = await listerDemandes(caveA.id, "traiter", MAINTENANT, b);
    expect(apres.ignoreesSemaine).toBe(avant.ignoreesSemaine + 2);
    expect(apres.liste.length).toBe(avant.liste.length);
  });

  it("une réclamation reste à la main, sans brouillon", async () => {
    const r = await recevoir(caveA, { categorie: "reclamation" });
    const d = (await lireDemande(caveA.id, (r as { id: string }).id, b))!;
    expect(d.etat).toBe("a_la_main");
    expect(d.reponse).toBeNull();
    expect(d.raison).toBeTruthy();
  });

  it("si l'IA échoue, la demande est gardée et passe à la main", async () => {
    const r = await recevoirDemande(caveA, entrant(), {
      source: "recue",
      analyseur: async () => {
        throw new AnalyseImpossible("délai");
      },
      maintenant: MAINTENANT,
      b,
    });
    const d = (await lireDemande(caveA.id, (r as { id: string }).id, b))!;
    expect(d.etat).toBe("a_la_main");
    expect(d.raison).toMatch(/pas pu lire/);
  });

  it.each(["email", "whatsapp"] as const)("assistant coupé : %s reste à la main sans lecture par l'IA", async (canal) => {
    await reglerAssistant(caveA.id, { actif: false, automatique: true }, b);
    const coupee = await recharger(caveA);
    expect(coupee.assistantAutomatique).toBe(false);
    let appele = false;
    const r = await recevoirDemande(coupee, entrant({ canal }), {
      source: "recue",
      analyseur: async () => {
        appele = true;
        return analyse();
      },
      maintenant: MAINTENANT,
      b,
    });
    expect(appele).toBe(false);
    expect(r).toMatchObject({ etat: "a_la_main" });
    await reglerAssistant(caveA.id, { actif: true, automatique: false }, b);
    caveA = await recharger(caveA);
  });

  it("mode automatique : une demande simple au créneau libre part seule", async () => {
    await reglerAssistant(caveA.id, { actif: true, automatique: true }, b);
    const auto = await recharger(caveA);
    const r = await recevoir(auto);
    expect(r).toMatchObject({ etat: "envoyee", envoiAuto: true });
    const d = (await lireDemande(caveA.id, (r as { id: string }).id, b))!;
    expect(d.valideePar).toBe("automatique");
    expect(d.envoi).toBe("a_envoyer");
    await reglerAssistant(caveA.id, { actif: true, automatique: false }, b);
    caveA = await recharger(caveA);
  });

  it("le message vide est refusé", async () => {
    await expect(recevoir(caveA, {}, { texte: "   " })).rejects.toThrow(/vide/);
  });
});

describe("E6.5 — la cave relit en français le brouillon écrit dans une autre langue", () => {
  it("allemand et anglais : le même message en français ; français : pas de doublon ; à la main : rien", async () => {
    const cave = await nouvelleCave("francais");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [6], "15:00", b);
    const lire = async (a: Partial<Analyse>, c = cave) => {
      const { id } = (await recevoir(c, { offreId: o, ...a })) as { id: string };
      return (await lireDemande(cave.id, id, b))!;
    };
    const de = await lire({ langue: "de" });
    expect(de.reponse).toMatch(/Freundliche Grüsse/);
    expect(de.reponseFr).toMatch(/^Bonjour/);
    // Mêmes heures, mêmes places, même lien : la cave relit ce qui part.
    const lien = de.reponse!.match(/https?:\S+/)![0];
    expect(de.reponseFr).toContain(lien);
    expect(de.reponseFr).toContain("15:00");
    expect((await lire({ langue: "en" })).reponseFr).toMatch(/^Bonjour/);
    expect((await lire({ langue: "fr" })).reponseFr).toBeNull();
    expect((await lire({ langue: "de", categorie: "question" })).reponseFr).toBeNull();
    // Partie en automatique : la cave la relit après coup.
    expect(await lire({ langue: "de" }, { ...cave, assistantAutomatique: true })).toMatchObject({ valideePar: "automatique", reponseFr: expect.stringMatching(/^Bonjour/) });
  });
});

describe("cloisonnement", () => {
  it("une cave ne voit ni ne lit les demandes d'une autre", async () => {
    const r = await recevoir(caveA);
    const id = (r as { id: string }).id;
    expect(await lireDemande(caveB.id, id, b)).toBeNull();
    const { liste } = await listerDemandes(caveB.id, "traiter", MAINTENANT, b);
    expect(liste).toEqual([]);
    await expect(classerDemande(caveB.id, id, b)).rejects.toThrow(/n'existe pas/);
  });
});

describe("E6.5 — valider la réponse", () => {
  it.each(["10:00", "11:00"])("refuse le texte entier si une seule proposition est passée ou supprimée (%s)", async heure => {
    const { id } = await recevoir(caveA) as { id: string };
    const creneaux = [heure, "15:00"].map(h => ({ date: SAMEDI, heure: h, restantes: 6 }));
    await avecCave(caveA.id, tx => tx.update(demandes).set({ creneaux }).where(eq(demandes.id, id)), b);
    const maintenant = new Date("2026-12-05T09:30:00Z");
    expect(await validerReponse(caveA, id, "Deux possibilités", "Claire", { maintenant, b })).toEqual({ etat: "a_la_main", retires: 1 });
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ envoi: null });
    await expect(validerReponse(caveA, id, "Deux possibilités", "Claire", { maintenant, b })).rejects.toThrow(/Réécris/);
  });

  it("revérifie les créneaux : rempli entre-temps, rien ne part et la main revient à la cave", async () => {
    const r = await recevoir(caveA, { heure: "10:00", adultes: 6 });
    const id = (r as { id: string }).id;
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d.creneauxProposes.map((c) => c.heure)).toContain("10:00");
    await creerReservation(
      caveA,
      { offreId: degustation, date: SAMEDI, heure: "10:00", adultes: 1, enfants: 0, nom: "Autre", contact: "autre@example.com", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false },
      MAINTENANT,
      b,
    );
    // 10:00 n'a plus 6 places ; 15:00 a pu être proposé aussi : on ne garde que ce qui tient encore.
    const v = await validerReponse(caveA, id, d.reponse!, "Claire", { maintenant: MAINTENANT, b });
    const apres = (await lireDemande(caveA.id, id, b))!;
    expect(apres.creneauxProposes.some((c) => c.heure === "10:00")).toBe(false);
    if (v.etat === "a_la_main") expect(apres.envoi).toBeNull();
    else expect(v.retires).toBeGreaterThan(0);
  });

  it("valide : la réponse part à l'envoi, et une seconde validation est refusée", async () => {
    const r = await recevoir(caveA);
    const id = (r as { id: string }).id;
    const v = await validerReponse(caveA, id, "Bonjour, venez samedi à 15:00.", "Claire", { maintenant: MAINTENANT, b });
    expect(v).toEqual({ etat: "envoyee", retires: 0 });
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d).toMatchObject({ reponse: "Bonjour, venez samedi à 15:00.", valideePar: "Claire", envoi: "a_envoyer" });
    await expect(validerReponse(caveA, id, "x", "Claire", { maintenant: MAINTENANT, b })).rejects.toThrow(/déjà une réponse/);
  });

  it("corriger le français d'une réponse proposée garde ses créneaux, revérifiés à l'envoi", async () => {
    const { id } = (await recevoir(caveA, { langue: "de" })) as { id: string };
    const avant = (await lireDemande(caveA.id, id, b))!;
    expect(avant.creneauxProposes.length).toBeGreaterThan(0);
    await preparerReponse(caveA.id, id, "Avec plaisir.", async (t) => `[de] ${t}`, b, empreinteReponse(avant), true);
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d).toMatchObject({ etat: "brouillon", reponse: "[de] Avec plaisir.", reponseFr: "Avec plaisir.", creneauxProposes: avant.creneauxProposes });
    expect((await validerReponse(caveA, id, d.reponse!, "Claire", { maintenant: MAINTENANT, b })).etat).toBe("envoyee");
  });

  it("une demande à la main : la cave écrit en français, l'IA traduit, et c'est un brouillon à relire", async () => {
    const r = await recevoir(caveA, { categorie: "question", langue: "de" });
    const id = (r as { id: string }).id;
    await preparerReponse(caveA.id, id, "Oui, nous avons un parking.", async (t, vers) => `[${vers}] ${t}`, b);
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d).toMatchObject({ etat: "brouillon", reponse: "[de] Oui, nous avons un parking.", reponseFr: "Oui, nous avons un parking." });
    const v = await validerReponse(caveA, id, d.reponse!, "Claire", { maintenant: MAINTENANT, b });
    expect(v.etat).toBe("repondue");
  });
});

describe("Deux écrans ouverts sur la même demande", () => {
  const traduire = async (t: string) => `[de] ${t}`;
  const affichee = async (id: string) => empreinteReponse((await lireDemande(caveA.id, id, b))!);

  it("l'ancien brouillon ne part plus après qu'un collègue a réécrit la réponse ; la version relue part", async () => {
    const { id } = (await recevoir(caveA, { langue: "de" })) as { id: string };
    const ancien = (await lireDemande(caveA.id, id, b))!;
    const version = empreinteReponse(ancien);
    await preparerReponse(caveA.id, id, "Désolé, le caveau est fermé.", traduire, b, version);
    await expect(validerReponse(caveA, id, ancien.reponse!, "Claire", { maintenant: MAINTENANT, b, version })).rejects.toThrow(/changé/);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "brouillon", reponse: "[de] Désolé, le caveau est fermé.", envoi: null, reponduLe: null });
    expect(await validerReponse(caveA, id, "[de] Désolé, le caveau est fermé.", "Claire", { maintenant: MAINTENANT, b, version: await affichee(id) })).toMatchObject({ etat: "repondue" });
  });

  it("réécrire depuis un écran dépassé n'écrase pas la réponse du collègue, et n'appelle pas l'IA", async () => {
    const { id } = (await recevoir(caveA, { categorie: "question", langue: "de" })) as { id: string };
    const version = await affichee(id);
    await preparerReponse(caveA.id, id, "Oui, un parking.", traduire, b, version);
    const traducteur = vi.fn(traduire);
    await expect(preparerReponse(caveA.id, id, "Non.", traducteur, b, version)).rejects.toThrow(/changé/);
    expect(traducteur).not.toHaveBeenCalled();
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reponse: "[de] Oui, un parking." });
  });

  it("classer depuis un écran dépassé ne cache pas la réponse du collègue ; depuis l'écran à jour, oui", async () => {
    const { id } = (await recevoir(caveA, { categorie: "question", langue: "de" })) as { id: string };
    const version = await affichee(id);
    await preparerReponse(caveA.id, id, "Oui, un parking.", traduire, b, version);
    await expect(classerDemande(caveA.id, id, b, version)).rejects.toThrow(/changé/);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "brouillon", reponse: "[de] Oui, un parking." });
    // La liste montre la même empreinte que la fiche : son bouton « Classer » marche.
    const ligne = (await listerDemandes(caveA.id, "traiter", MAINTENANT, b)).liste.find((l) => l.id === id)!;
    await classerDemande(caveA.id, id, b, empreinteReponse(ligne));
    expect((await lireDemande(caveA.id, id, b))!.etat).toBe("classee");
  });

  it("le collègue enregistre pendant la traduction : sa réponse reste", async () => {
    const { id } = (await recevoir(caveA, { categorie: "question", langue: "de" })) as { id: string };
    const version = await affichee(id);
    const lente = async (t: string) => {
      await preparerReponse(caveA.id, id, "Oui, un parking.", traduire, b, version);
      return traduire(t);
    };
    await expect(preparerReponse(caveA.id, id, "Non.", lente, b, version)).rejects.toThrow(/changé/);
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ reponse: "[de] Oui, un parking." });
  });
});

describe("E6.6 — inscrire la réservation", () => {
  it("le visiteur confirme : la réservation s'inscrit, liée à la demande", async () => {
    const r = await recevoir(caveA);
    const id = (r as { id: string }).id;
    await validerReponse(caveA, id, "ok", "Claire", { maintenant: MAINTENANT, b });
    await expect(inscrireDepuisDemande(caveA, id, { date: SAMEDI, heure: "11:00" }, MAINTENANT, b)).rejects.toThrow(/pas été proposé/);
    const { reservationId } = await inscrireDepuisDemande(caveA, id, { date: SAMEDI, heure: "15:00" }, MAINTENANT, b);
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d).toMatchObject({ etat: "inscrite", reservationId });
    expect(d.reservationNumero).toBeGreaterThan(0);
    const [creation] = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, reservationId)), b);
    expect(creation.details).not.toHaveProperty("marque");
  });

  it("le visiteur réserve lui-même par le lien : la demande de la même adresse est inscrite", async () => {
    const email = "lien@example.com";
    const r = await recevoir(caveA, {}, { expediteurContact: email });
    const id = (r as { id: string }).id;
    await validerReponse(caveA, id, "ok", "Claire", { maintenant: MAINTENANT, b });
    const res = await reserverEnLigne(
      caveA,
      {
        offreId: degustation, date: SAMEDI, heure: "15:00", adultes: 2, enfants: 0, options: [], nom: "Anna", email: "Lien@Example.com",
        telephone: "", remarques: "", accord: false, cleSoumission: crypto.randomUUID(), langue: "fr", jetonFormulaire: signerFormulaire(new Date(MAINTENANT.getTime() - 10_000), "cle"), piege: "",
      },
      { maintenant: MAINTENANT, adresseIp: "203.0.113.9", cle: "cle" },
      b,
    );
    expect(res.ok).toBe(true);
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d.etat).toBe("inscrite");
  });
});

describe("envoi (garde-fou D-064)", () => {
  it("en mode essai rien ne part ; WhatsApp reste à copier", async () => {
    const mail = await recevoir(caveA);
    await validerReponse(caveA, (mail as { id: string }).id, "ok", "Claire", { maintenant: MAINTENANT, b });
    const wa = await recevoir(caveA, {}, { canal: "whatsapp", expediteurContact: "+41790000000" });
    await validerReponse(caveA, (wa as { id: string }).id, "ok", "Claire", { maintenant: MAINTENANT, b });
    let appels = 0;
    const partis = await expedierReponses(caveA.id, {
      maintenant: MAINTENANT,
      config: { mode: "essai", cle: null, expediteur: null, adressesTest: [] },
      envoyer: async () => {
        appels++;
        return { id: null };
      },
      b,
    });
    expect(partis).toBe(0);
    expect(appels).toBe(0);
    const m = (await lireDemande(caveA.id, (mail as { id: string }).id, b))!;
    const w = (await lireDemande(caveA.id, (wa as { id: string }).id, b))!;
    expect(m.envoi).not.toBe("envoye");
    expect(w.envoi).toBe("bloque");
    expect(w.erreurEnvoi).toMatch(/copie la réponse/);
  });
});

describe("tâche du soir", () => {
  it("reprend les réponses restées à envoyer, cave par cave", async () => {
    const r = await recevoir(caveA);
    await validerReponse(caveA, (r as { id: string }).id, "ok", "Claire", { maintenant: MAINTENANT, b });
    await reprendreReponses(b);
    const d = (await lireDemande(caveA.id, (r as { id: string }).id, b))!;
    expect(d.envoi).not.toBe("a_envoyer");
  });
});

describe("listes et compteurs", () => {
  it("à traiter et traitées se séparent ; le compteur suit", async () => {
    const r = await recevoir(caveA);
    const id = (r as { id: string }).id;
    const avant = await compterDemandes(caveA.id, b);
    await classerDemande(caveA.id, id, b);
    expect(await compterDemandes(caveA.id, b)).toBe(avant - 1);
    const traitees = await listerDemandes(caveA.id, "traitees", MAINTENANT, b);
    expect(traitees.liste.some((l) => l.id === id)).toBe(true);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b);
    expect(lignes.map((l) => l.action)).toEqual(expect.arrayContaining(["recue", "classee"]));
  });
});

describe("E6.7 — l'assistant du vigneron", () => {
  it("qui vient samedi, et combien de places", async () => {
    const qui = await reservationsEntre(caveA.id, { du: SAMEDI, au: SAMEDI }, b);
    expect(qui.length).toBeGreaterThan(0);
    expect(qui[0]).toMatchObject({ titreOffre: "Dégustation" });
    const { creneaux } = await placesEntre(caveA, SAMEDI, SAMEDI, MAINTENANT, b);
    expect(creneaux.map((p) => p.heure)).toEqual(["10:00", "15:00"]);
    expect(creneaux[0]).toMatchObject({ capacite: 6, date: SAMEDI });
    expect(await reservationsEntre(caveB.id, { du: SAMEDI, au: SAMEDI }, b)).toEqual([]);
    // Chaque cave a ses numéros : B peut avoir le même, jamais la réservation de A.
    expect((await reservationsEntre(caveB.id, { numero: qui[0].numero }, b)).map((r) => r.id)).not.toContain(qui[0].id);
  });

  it("sur plusieurs jours, dans l'ordre ; la recherche et le numéro resserrent", async () => {
    const { creneaux } = await placesEntre(caveA, SAMEDI, "2026-12-13", MAINTENANT, b);
    const dates = creneaux.map((c) => c.date);
    expect(dates).toEqual([...dates].sort());
    expect(new Set(dates)).toContain("2026-12-12");
    const [r] = await reservationsEntre(caveA.id, { du: SAMEDI, au: SAMEDI }, b);
    expect((await reservationsEntre(caveA.id, { numero: r.numero }, b)).map((x) => x.id)).toEqual([r.id]);
    expect(await reservationsEntre(caveA.id, { du: "2026-01-01", au: "2026-12-31", q: "introuvable-xyz" }, b)).toEqual([]);
  });
});

describe("la base", () => {
  it("les demandes d'une cave sont invisibles sous le rôle de l'application pour une autre", async () => {
    const vues = await avecCave(caveB.id, (tx) => tx.select({ id: demandes.id }).from(demandes), b);
    expect(vues).toEqual([]);
  });
});

describe("Audit du 5.12.2026 — rien ne part ni ne s'inscrit deux fois", () => {
  it("n° 7 : deux envois lancés au même instant (deux e-mails reçus ensemble) : la réponse part une seule fois", async () => {
    const r = await recevoir(caveA, {}, { expediteurContact: "double@example.com" });
    await validerReponse(caveA, (r as { id: string }).id, "ok", "Claire", { maintenant: MAINTENANT, b });
    const vers: string[] = [];
    const envoi = () =>
      expedierReponses(caveA.id, {
        maintenant: MAINTENANT,
        config: { mode: "reel", cle: "cle", expediteur: "cave@example.com", adressesTest: [] },
        envoyer: async (e) => {
          vers.push(e.a.email);
          return { id: null };
        },
        b,
      });
    await Promise.all([envoi(), envoi(), envoi()]);
    expect(vers.filter((v) => v === "double@example.com")).toHaveLength(1);
  });

  const caveOuverte = async (slug: string) => {
    const cave = await nouvelleCave(slug);
    const offreId = await offre(cave);
    await ajouterHoraires(cave.id, offreId, [6], "15:00", b);
    return { cave, offreId };
  };

  it("une réponse pas partie est dite à Sam, plus quand la cave s'en est occupée ni trois jours après", async () => {
    const cave = await nouvelleCave("reponse-en-echec");
    const r = await recevoir(cave, { offreId: null }, { expediteurContact: "echec@example.com" });
    const id = (r as { id: string }).id;
    await validerReponse(cave, id, "ok", "Claire", { maintenant: MAINTENANT, b });
    const envoi = (maintenant: Date, bilan?: Bilan) =>
      expedierReponses(cave.id, { maintenant, bilan, b, config: { mode: "reel", cle: "cle", expediteur: "cave@example.com", adressesTest: [] }, envoyer: async () => { throw new Error("refus"); } });
    await envoi(new Date());
    const alertes = async (heures: number) => {
      const bilan: Bilan = { fait: 0, echec: 0, alertes: [] };
      await envoi(new Date(Date.now() + heures * 3_600_000), bilan);
      return bilan.alertes;
    };
    expect(await alertes(24)).toEqual([`${cave.nom} — envois en échec définitif depuis deux jours : 1`]);
    expect(await alertes(72)).toEqual([]);
    await avecCave(cave.id, (tx) => tx.update(demandes).set({ etat: "classee", modifieeLe: new Date() }).where(eq(demandes.id, id)), b);
    expect(await alertes(0)).toEqual([]);
  });

  it("inscrire une demande d'un contact connu sous un autre nom : l'appelant l'apprend", async () => {
    const { cave, offreId } = await caveOuverte("demande-connue");
    const inscrire = async (expediteurNom: string) => {
      const { id } = (await recevoir(cave, { offreId }, { expediteurNom, expediteurContact: "famille.rey@example.com" })) as { id: string };
      await validerReponse(cave, id, "ok", "Claire", { maintenant: MAINTENANT, b });
      return inscrireDepuisDemande(cave, id, { date: SAMEDI, heure: "15:00" }, MAINTENANT, b);
    };
    expect((await inscrire("Jean Rey")).nomFiche).toBeUndefined();
    expect((await inscrire("Marie Rey")).nomFiche).toBe("Jean Rey");
  });

  it("n° 8 : deux touchers sur « Inscrire » : une seule réservation", async () => {
    const r = await recevoir(caveA);
    const id = (r as { id: string }).id;
    await validerReponse(caveA, id, "ok", "Claire", { maintenant: MAINTENANT, b });
    const essais = await Promise.all([1, 2].map(() => inscrireDepuisDemande(caveA, id, { date: SAMEDI, heure: "15:00" }, MAINTENANT, b)));
    // Le second toucher montre la même réservation, sans en créer une autre ni afficher d'erreur.
    expect(essais[0].reservationId).toBe(essais[1].reservationId);
    const d = (await lireDemande(caveA.id, id, b))!;
    expect(d).toMatchObject({ etat: "inscrite", reservationId: essais[0].reservationId });
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(reservations).where(eq(reservations.visiteurId, d.visiteurId!)), b);
    expect(lignes.filter((l) => l.date === SAMEDI && l.heure === "15:00")).toHaveLength(1);
  });
});

it("les réponses e-mail et WhatsApp attendent la validation", async () => {
  const c = await nouvelleCave("reponses-privees");
  const ids = [];
  for (const canal of ["email", "whatsapp"] as const) {
    const r = await recevoir(c, { offreId: null }, { canal, expediteurContact: canal === "email" ? "test@test.ch" : "+41790000000" });
    if (r.ignoree) throw new Error();
    await validerReponse(c, r.id, "ok", "Claire", { maintenant: MAINTENANT, b });
    ids.push(r.id);
  }
  for (const validation of ["en_attente", "refusee", "validee"] as const) {
    await avecCave(c.id, tx => tx.update(caves).set({ validation }).where(eq(caves.id, c.id)), b);
    const bilan = { fait: 0, echec: 0, alertes: [] };
    await expedierReponses(c.id, { b, bilan, config: { mode: "essai", cle: null, expediteur: null, adressesTest: [] } });
    if (validation !== "validee") expect(bilan).toEqual({ fait: 0, echec: 0, alertes: [] });
    for (const id of ids) expect((await lireDemande(c.id, id, b))?.envoi === "a_envoyer").toBe(validation !== "validee");
  }
});

it("ne remet pas au transport une réponse qui a expiré dans la file", async () => {
  const { id } = await recevoir(caveA) as { id: string };
  await validerReponse(caveA, id, "Samedi", "Claire", { maintenant: MAINTENANT, b });
  await expedierReponses(caveA.id, { maintenant: new Date("2026-12-06T10:00:00Z"), b,
    config: { mode: "essai", cle: null, expediteur: null, adressesTest: [] } });
  expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat: "a_la_main", envoi: null });
});

it("annule un classement dans la seule cave concernée", async () => {
  const { id } = await recevoir(caveA, { categorie: "groupe" }) as { id: string };
  await classerDemande(caveA.id, id, b);
  await expect(rouvrirDemande(caveB.id, id, b)).rejects.toThrow();
  await rouvrirDemande(caveA.id, id, b);
  expect((await lireDemande(caveA.id, id, b))?.etat).toBe("a_chiffrer");
  await expect(rouvrirDemande(caveA.id, id, b)).rejects.toThrow();
});

it.each(["classee", "inscrite"] as const)("retire une seule fois la réponse périmée déjà %s", async etat => {
  const { id } = await recevoir(caveA) as { id: string };
  const reservationId = etat === "inscrite" ? (await creerReservation(caveA, {
    offreId: degustation, date: "2026-12-12", heure: "15:00", adultes: 2, enfants: 0, nom: "Rey",
    contact: "rey@example.com", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false,
  }, MAINTENANT, b)).id : null;
  await avecCave(caveA.id, tx => tx.update(demandes).set({ etat, reservationId, envoi: "a_envoyer",
    creneaux: [{ date: SAMEDI, heure: "15:00", restantes: 6 }] }).where(eq(demandes.id, id)), b);
  for (let i = 0; i < 2; i++) {
    await expedierReponses(caveA.id, { maintenant: new Date("2026-12-06T10:00:00Z"), b,
      config: { mode: "essai", cle: null, expediteur: null, adressesTest: [] } });
    expect(await lireDemande(caveA.id, id, b)).toMatchObject({ etat, reservationId, envoi: null });
  }
  const lignes = await avecCave(caveA.id, tx => tx.select().from(journal).where(eq(journal.objetId, id)), b);
  expect(lignes.filter(l => l.action === "creneaux_remplis")).toHaveLength(1);
});

describe("D-152 — ce qui se compte dès le premier jour", () => {
  const traces = (caveId: string, objetId: string, action: string) =>
    avecCave(caveId, async (tx) => (await tx.select().from(journal).where(and(eq(journal.objetId, objetId), eq(journal.action, action))).orderBy(asc(journal.le))).map((l) => l.details as Record<string, unknown>), b);
  const validees = (id: string) => traces(caveA.id, id, "reponse_validee");
  const valider = (id: string, texte: string) => validerReponse(caveA, id, texte, "Claire", { maintenant: MAINTENANT, b });
  const brouillon = async (a: Partial<Analyse> = {}) => {
    const { id } = (await recevoir(caveA, a)) as { id: string };
    return (await lireDemande(caveA.id, id, b))!;
  };

  it("brouillon envoyé tel quel, même avec les retours à la ligne du navigateur", async () => {
    const d = await brouillon();
    expect(d.reponse).toContain("\n");
    await valider(d.id, d.reponse!.replace(/\n/g, "\r\n"));
    expect(await validees(d.id)).toEqual([expect.objectContaining({ origine: "assistant", modifiee: false })]);
    expect((await lireDemande(caveA.id, d.id, b))!.reponse).toBe(d.reponse);
  });

  it("un mot changé : corrigé", async () => {
    const d = await brouillon();
    await valider(d.id, `${d.reponse} Santé !`);
    expect(await validees(d.id)).toEqual([expect.objectContaining({ origine: "assistant", modifiee: true })]);
  });

  it("réponse écrite à la main, puis traduite : « main », et le français reste lisible malgré les \\r\\n", async () => {
    const d = await brouillon({ categorie: "question", langue: "de" });
    await preparerReponse(caveA.id, d.id, "Oui.\nÀ samedi.", async (t) => `DE ${t}`, b);
    const traduit = (await lireDemande(caveA.id, d.id, b))!;
    await valider(d.id, traduit.reponse!.replace(/\n/g, "\r\n"));
    expect(await validees(d.id)).toEqual([expect.objectContaining({ origine: "main", modifiee: false })]);
    expect((await lireDemande(caveA.id, d.id, b))!.reponseFr).toBe("Oui.\nÀ samedi.");
  });

  it("créneau rempli avant l'envoi, réponse réécrite et revalidée : deux lignes, la dernière en « main »", async () => {
    const cave = await nouvelleCave("mesures-rempli");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [6], "15:00", b);
    const { id } = (await recevoir(cave, { offreId: o, adultes: 6 })) as { id: string };
    const d = (await lireDemande(cave.id, id, b))!;
    await validerReponse(cave, id, d.reponse!, "Claire", { maintenant: MAINTENANT, b });
    await creerReservation(cave, { offreId: o, date: SAMEDI, heure: "15:00", adultes: 3, enfants: 0, nom: "Autre", contact: "autre@example.com", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false }, MAINTENANT, b);
    await expedierReponses(cave.id, { maintenant: MAINTENANT, config: { mode: "essai", cle: null, expediteur: null, adressesTest: [] }, b });
    await preparerReponse(cave.id, id, "Désolé, c'est complet.", async (t) => t, b);
    await validerReponse(cave, id, "Désolé, c'est complet.", "Claire", { maintenant: MAINTENANT, b });
    expect((await traces(cave.id, id, "reponse_validee")).map((x) => x.origine)).toEqual(["assistant", "main"]);
  });

  it("classée, rouverte, validée : une seule ligne", async () => {
    const d = await brouillon();
    await classerDemande(caveA.id, d.id, b);
    await rouvrirDemande(caveA.id, d.id, b);
    await valider(d.id, d.reponse!);
    expect(await validees(d.id)).toHaveLength(1);
  });

  it("réception : collée ou reçue, avec ou sans brouillon ; l'envoi automatique n'est pas une validation", async () => {
    const { id: colle } = (await recevoirDemande(caveA, entrant(), { analyseur: lecteur({ categorie: "reclamation" }), source: "collee", maintenant: MAINTENANT, b })) as { id: string };
    expect(await traces(caveA.id, colle, "recue")).toEqual([expect.objectContaining({ source: "collee", brouillon: false, auto: false })]);
    const cave = await nouvelleCave("mesures-auto");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [6], "15:00", b);
    const { id: auto, envoiAuto } = (await recevoir({ ...cave, assistantAutomatique: true }, { offreId: o })) as { id: string; envoiAuto: boolean };
    expect(envoiAuto).toBe(true);
    expect(await traces(cave.id, auto, "recue")).toEqual([expect.objectContaining({ source: "recue", brouillon: true, auto: true })]);
    expect(await traces(cave.id, auto, "reponse_validee")).toEqual([]);
  });

  it("question à l'assistant : une ligne, sans texte, invisible pour une autre cave", async () => {
    await noterQuestion(caveA.id, false, b);
    await noterQuestion(caveA.id, true, b);
    expect(await traces(caveA.id, caveA.id, "assistant_question")).toEqual([{ voix: false }, { voix: true }]);
    expect(await traces(caveB.id, caveA.id, "assistant_question")).toEqual([]);
  });
});

it("une réponse d'une cave de démonstration ne part pas, même en réel ; celle d'une cave ordinaire part", async () => {
  const config = { mode: "reel" as const, cle: "k", expediteur: "r@encave.test", adressesTest: [] };
  for (const demonstration of [true, false]) {
    const cave = await nouvelleCave(`reponse-demo-${demonstration}`);
    await avecCave(cave.id, (tx) => tx.update(caves).set({ demonstration }).where(eq(caves.id, cave.id)), b);
    const { id } = (await recevoir(cave, { categorie: "groupe", offreId: null }, { expediteurContact: "tiers@exemple.ch" })) as { id: string };
    await validerReponse(cave, id, "Texte libre", "Claire", { maintenant: MAINTENANT, b });
    const envoyes: string[] = [];
    await expedierReponses(cave.id, { maintenant: MAINTENANT, config, envoyer: async (e) => (envoyes.push(e.a.email), { id: null }), b });
    expect(envoyes).toEqual(demonstration ? [] : ["tiers@exemple.ch"]);
    expect((await lireDemande(cave.id, id, b))!.envoi).toBe(demonstration ? "simule" : "envoye");
  }
});
