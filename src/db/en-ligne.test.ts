// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import * as limites from "./limites";
import { and, eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { accordsNouvelles, caves, journal, messagesCave, messagesVisiteur, offres, offreTextes, reservations, tentativesEnLigne, visiteurs } from "./schema";
import { archiverOffre, creerOffre, lireOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires, bloquerCreneau, changerModeDisponibilite } from "./calendrier";
import { chargerListe, confirmerDemande, creerReservation, lireReservation, lireVisiteur, marquerVue } from "./reservations";
import { chargerCalendrier } from "./calendrier";
import { lireJournee } from "./jour";
import { estNouvelle } from "@/domaine/reservations/regles";
import { envoyerPourCave } from "./notifications";
import { lireModule, offresDesConditions, reserverEnLigne, type DemandeEnLigne } from "./en-ligne";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { signerFormulaire } from "@/domaine/module/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
let immediate: string;
let parLaCave: string;
let devis: string;
let surDemande: string;
let offreB: string;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const MARDI = "2026-12-08";
const CLE = "cle-de-test";
const ctx = (ip = "203.0.113.1", maintenant = MAINTENANT) => ({ maintenant, adresseIp: ip, cle: CLE });
const jeton = (maintenant = MAINTENANT) => signerFormulaire(new Date(maintenant.getTime() - 10_000), CLE);
let n = 0;
/** Une adresse et une IP nouvelles à chaque demande : la limite par fenêtre se teste à part. */
const unique = () => `${++n}`;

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

async function offre(cave: Cave, m: Record<string, unknown> = {}, allemand = true) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "Cinq vins", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "6", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "4", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "",
    options: [{ nom: "Planchette", prix: "18" }], ...m,
  });
  const id = await creerOffre(cave, s, b);
  if (allemand) await avecCave(cave.id, (tx) => tx.insert(offreTextes).values({ offreId: id, caveId: cave.id, langue: "de", titre: "Degustation", description: "Fünf Weine", etat: "relu", lieu: "Im Weinkeller", options: ["Brettchen"] }), b);
  expect(await publierOffre(cave, id, allemand ? [] : ["de"], b)).toEqual({ ok: true });
  return id;
}

const demande = (m: Partial<DemandeEnLigne> = {}): DemandeEnLigne => {
  const u = unique();
  return {
    offreId: immediate, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, options: [], nom: "Anna Müller",
    email: `anna${u}@example.com`, telephone: "", remarques: "", accord: false, cleSoumission: crypto.randomUUID(), langue: "de", jetonFormulaire: jeton(), piege: "", ...m,
  };
};

async function reservationPar(jetonLien: string) {
  const [r] = await avecCave(caveA.id, (tx) => tx.select().from(reservations).where(eq(reservations.jeton, jetonLien)), b);
  return (await lireReservation(caveA.id, r.id, b))!;
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("module-a");
  caveB = await nouvelleCave("module-b");
  immediate = await offre(caveA);
  await ajouterHoraires(caveA.id, immediate, [2, 3, 4, 5, 6], "10:00", b);
  await ajouterHoraires(caveA.id, immediate, [2, 3, 4, 5, 6], "15:00", b);
  parLaCave = await offre(caveA, { titre: "Visite", confirmation: "par_la_cave" });
  await ajouterHoraires(caveA.id, parLaCave, [3], "14:00", b);
  devis = await offre(caveA, { type: "groupe", titre: "Sortie d'entreprise", modePrix: "sur_devis", prix: "", prixEnfant: "", personnesMin: "10", personnesMax: "40", duree: "" });
  await changerModeDisponibilite(caveA.id, devis, "sur_demande", b);
  surDemande = await offre(caveA, { titre: "Sur demande", modePrix: "gratuit", prix: "", prixEnfant: "" }, false);
  await changerModeDisponibilite(caveA.id, surDemande, "sur_demande", b);
  offreB = await offre(caveB);
  await ajouterHoraires(caveB.id, offreB, [2], "10:00", b);
});
afterAll(async () => fermer());

describe("E5.3 et E5.4 — ce que le module montre", () => {
  it("en allemand : les offres relues en allemand, avec leur premier jour ; une offre pas traduite reste visible en français, signalée", async () => {
    const m = await lireModule(caveA, "de", MAINTENANT, {}, b);
    expect(m.offres.filter((o) => !o.enFrancais).map((o) => o.titre)).toEqual(["Degustation", "Degustation", "Degustation"]);
    expect(m.offres.find((o) => o.id === immediate)).toMatchObject({ premierJour: "2026-12-01", lieu: "Im Weinkeller", enFrancais: false });
    expect(m.offres.find((o) => o.id === surDemande)).toMatchObject({ titre: "Sur demande", enFrancais: true });
    // Retour des testeurs (D-091) : l'option dans la langue du visiteur.
    expect(m.offres.find((o) => o.id === immediate)?.options.map((x) => x.nom)).toEqual(["Brettchen"]);
  });
  it("S4 — les informations pratiques suivent l'offre, telles quelles", async () => {
    const id = await offre(caveA, { titre: "Avec parking", infosPratiques: "Parking devant.\nSonne." });
    await changerModeDisponibilite(caveA.id, id, "sur_demande", b);
    expect((await lireModule(caveA, "de", MAINTENANT, {}, b)).offres.find((o) => o.id === id)?.infosPratiques).toBe("Parking devant.\nSonne.");
    await archiverOffre(caveA.id, id, b);
  });
  it("TWINT : la page des conditions liste les offres visibles dans la langue, avec leur délai d'annulation", async () => {
    const de = await offresDesConditions(caveA, "de", b);
    expect(de.length).toBeGreaterThan(0);
    expect(de[0]).toMatchObject({ titre: "Degustation", annulationGratuiteHeures: 24 });
    expect((await offresDesConditions(caveA, "fr", b)).map((o) => o.titre)).toContain("Sur demande");
  });

  it("en français : l'offre sur demande aussi, sans premier jour", async () => {
    const m = await lireModule(caveA, "fr", MAINTENANT, {}, b);
    expect(m.offres.find((o) => o.id === surDemande)).toMatchObject({ surDemande: true, premierJour: null });
    expect(m.offres.find((o) => o.id === immediate)?.options.map((x) => x.nom)).toEqual(["Planchette"]);
  });
  it("les créneaux du mois : le délai minimum et les blocages ne s'affichent pas", async () => {
    await bloquerCreneau(caveA.id, immediate, "2026-12-02", "10:00", "Mise en bouteille", MAINTENANT, b);
    const m = await lireModule(caveA, "fr", MAINTENANT, { offreId: immediate, mois: "2026-12" }, b);
    expect(m.mois).toBe("2026-12-01");
    // 09:00 + 4 h de délai : 10:00 aujourd'hui est trop proche, 15:00 reste.
    expect(m.jours[0]).toEqual({ date: "2026-12-01", creneaux: [{ heure: "15:00", restantes: 6 }] });
    expect(m.jours[1]).toEqual({ date: "2026-12-02", creneaux: [{ heure: "15:00", restantes: 6 }] });
  });
  it("au-delà de l'horizon de la cave : rien, et le mois est ramené à la borne", async () => {
    const m = await lireModule(caveA, "fr", MAINTENANT, { offreId: immediate, mois: "2027-06" }, b);
    expect(m.mois).toBe("2027-01-01");
    expect(m.jours.every((j) => j.date <= "2027-01-30")).toBe(true);
  });
  it("une offre archivée disparaît", async () => {
    const id = await offre(caveA, { titre: "Éphémère" });
    await ajouterHoraires(caveA.id, id, [2], "11:00", b);
    expect((await lireModule(caveA, "fr", MAINTENANT, {}, b)).offres.some((o) => o.id === id)).toBe(true);
    await archiverOffre(caveA.id, id, b);
    expect((await lireModule(caveA, "fr", MAINTENANT, {}, b)).offres.some((o) => o.id === id)).toBe(false);
  });
});

describe("E5.3 — le visiteur réserve", () => {
  it("offre immédiate : confirmée, canal site, confirmation préparée, alerte à la cave, journal « visiteur »", async () => {
    const opt = (await lireOffre(caveA.id, immediate, b))!.options[0].id!;
    const res = await reserverEnLigne(caveA, demande({ enfants: 1, options: [{ optionId: opt, quantite: 1 }] }), ctx(unique()), b);
    expect(res).toMatchObject({ ok: true, issue: "confirmee" });
    if (!res.ok || !res.jeton) throw new Error();
    const r = await reservationPar(res.jeton);
    expect(r).toMatchObject({ statut: "confirmee", canal: "site", langue: "de", montantCentimes: 6800, adultes: 2, enfants: 1 });
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation"]);
    const alertes = await avecCave(caveA.id, (tx) => tx.select().from(messagesCave).where(eq(messagesCave.reservationId, r.id)), b);
    expect(alertes.map((a) => a.type)).toEqual(["nouvelle"]);
  });
  it("H-34 : venu par un assistant IA, la réservation garde son nom au journal ; sinon, rien", async () => {
    const lireJournal = async (jetonLien: string) => {
      const r = await reservationPar(jetonLien);
      return avecCave(caveA.id, (tx) => tx.select().from(journal).where(and(eq(journal.objetId, r.id), eq(journal.action, "creee"))), b);
    };
    const viaIa = await reserverEnLigne(caveA, demande({ origine: "chatgpt", heure: "15:00" }), ctx(unique()), b);
    if (!viaIa.ok || !viaIa.jeton) throw new Error();
    expect((await lireJournal(viaIa.jeton))[0].details).toMatchObject({ canal: "site", origine: "chatgpt" });
    const direct = await reserverEnLigne(caveA, demande({ heure: "15:00" }), ctx(unique()), b);
    if (!direct.ok || !direct.jeton) throw new Error();
    expect((await lireJournal(direct.jeton))[0].details).not.toHaveProperty("origine");
    // Un client qui réserve lui-même reçoit toujours sa confirmation (D-152).
    expect((await lireJournal(direct.jeton))[0].details).not.toHaveProperty("marque");
  });
  it("offre validée par la cave : demande, places tenues, message « demande reçue », alerte de demande", async () => {
    const res = await reserverEnLigne(caveA, demande({ offreId: parLaCave, date: "2026-12-02", heure: "14:00" }), ctx(unique()), b);
    expect(res).toMatchObject({ ok: true, issue: "demande" });
    if (!res.ok || !res.jeton) throw new Error();
    const r = await reservationPar(res.jeton);
    expect(r.statut).toBe("demandee");
    expect(r.messages.map((m) => m.type)).toEqual(["demande_recue"]);
    expect(r.historique[0].libelle).toBe("Demande reçue, à valider");
    const m = await lireModule(caveA, "fr", MAINTENANT, { offreId: parLaCave, mois: "2026-12" }, b);
    expect(m.jours.find((j) => j.date === "2026-12-02")!.creneaux[0].restantes).toBe(4);
  });
  it("sur devis et sur demande : une demande à chiffrer à la date souhaitée", async () => {
    const res = await reserverEnLigne(caveA, demande({ offreId: devis, date: "2026-12-10", heure: "16:30", adultes: 12 }), ctx(unique()), b);
    expect(res).toMatchObject({ ok: true, issue: "devis" });
    if (!res.ok || !res.jeton) throw new Error();
    expect(await reservationPar(res.jeton)).toMatchObject({ statut: "demandee", devis: "a_chiffrer", montantCentimes: null });
  });
  it("le visiteur ne force jamais : trop proche, bloqué, trop de monde, hors horizon, hors bornes", async () => {
    expect(await reserverEnLigne(caveA, demande({ date: "2026-12-01", heure: "10:00" }), ctx(unique()), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(caveA, demande({ date: "2026-12-02", heure: "10:00" }), ctx(unique()), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(caveA, demande({ date: "2026-12-09", heure: "11:00" }), ctx(unique()), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(caveA, demande({ date: "2027-03-02" }), ctx(unique()), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(caveA, demande({ adultes: 7 }), ctx(unique()), b)).toEqual({ ok: false, refus: "personnes" });
    expect(await reserverEnLigne(caveA, demande({ offreId: devis, date: "2026-12-10", heure: "16:30", adultes: 4 }), ctx(unique()), b)).toEqual({ ok: false, refus: "personnes" });
  });
  it("les dernières places : revérifiées à la validation, jamais de double réservation", async () => {
    const date = "2026-12-11";
    const deux = await Promise.all([reserverEnLigne(caveA, demande({ date, adultes: 4 }), ctx(unique()), b), reserverEnLigne(caveA, demande({ date, adultes: 4 }), ctx(unique()), b)]);
    expect(deux.filter((r) => r.ok)).toHaveLength(1);
    expect(deux.find((r) => !r.ok)).toEqual({ ok: false, refus: "places" });
  });
  it("un prix changé depuis la page des coordonnées : le visiteur le revoit, rien n'est écrit ; au prix du jour, c'est réservé", async () => {
    const id = await offre(caveA, { titre: "Prix qui change", personnesMax: "12" });
    await ajouterHoraires(caveA.id, id, [2], "11:00", b);
    const d = demande({ offreId: id, heure: "11:00", montantAffiche: 5000 });
    await avecCave(caveA.id, (tx) => tx.update(offres).set({ prixCentimes: 4000 }).where(eq(offres.id, id)), b);
    expect(await reserverEnLigne(caveA, d, ctx(`10.9.0.${unique()}`), b)).toEqual({ ok: false, refus: "conditions" });
    expect(await avecCave(caveA.id, (tx) => tx.select().from(reservations).where(eq(reservations.offreId, id)), b)).toEqual([]);
    const r = await reserverEnLigne(caveA, { ...d, montantAffiche: 8000 }, ctx(`10.9.0.${unique()}`), b);
    expect((await reservationPar((r as { jeton: string }).jeton)).montantCentimes).toBe(8000);
  });
  it("une offre d'une autre cave : indisponible ; une date souhaitée déjà passée : refusée", async () => {
    expect(await reserverEnLigne(caveA, demande({ offreId: offreB }), ctx(unique()), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(caveA, demande({ offreId: surDemande, date: "2026-11-30", heure: "16:00" }), ctx(unique()), b)).toMatchObject({ ok: false });
  });
});

describe("Section 12 — âge minimum (D-074)", () => {
  it("18 ans par défaut ; jamais sous les 16 ans légaux du vin", async () => {
    expect((await trouverCave(caveA.slug, b))?.ageMinimum).toBe(18);
    await expect(avecCave(caveA.id, (tx) => tx.update(caves).set({ ageMinimum: 15 }).where(eq(caves.id, caveA.id)), b)).rejects.toThrow();
    await avecCave(caveA.id, (tx) => tx.update(caves).set({ ageMinimum: 16 }).where(eq(caves.id, caveA.id)), b);
    await avecCave(caveA.id, (tx) => tx.update(caves).set({ ageMinimum: 18 }).where(eq(caves.id, caveA.id)), b);
  });
});

describe("E5.7 — accord pour recevoir des nouvelles", () => {
  it("coché : une ligne datée avec le texte ; pas coché : rien ; un visiteur connu garde sa fiche et sa langue", async () => {
    const email = "claire@example.com";
    const premier = await reserverEnLigne(caveA, demande({ email, nom: "Claire", langue: "fr", accord: true, date: "2026-12-15" }), ctx(unique()), b);
    const second = await reserverEnLigne(caveA, demande({ email: "CLAIRE@example.com", nom: "Quelqu'un d'autre", langue: "de", accord: false, date: "2026-12-16" }), ctx(unique()), b);
    expect(premier.ok && second.ok).toBe(true);
    const vs = await avecCave(caveA.id, (tx) => tx.select().from(visiteurs).where(eq(visiteurs.email, email)), b);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ nom: "Claire", langue: "fr" });
    const accords = await avecCave(caveA.id, (tx) => tx.select().from(accordsNouvelles).where(eq(accordsNouvelles.visiteurId, vs[0].id)), b);
    expect(accords).toHaveLength(1);
    expect(accords[0]).toMatchObject({ canal: "site", langue: "fr", texte: "Je veux bien recevoir des nouvelles de la cave, quelques fois par an." });
    if (!second.ok || !second.jeton) throw new Error();
    const r2 = await reservationPar(second.jeton);
    expect(r2.langue).toBe("fr");
    // La cave le voit : l'accord dans la fiche du visiteur, l'alerte dans la fiche de la réservation (campagne E5).
    expect((await lireVisiteur(caveA.id, vs[0].id, b))?.accord).toMatchObject({ langue: "fr" });
    expect((await lireReservation(caveA.id, r2.id, b))?.alertes).toHaveLength(1);
  });
});

describe("E5.8 — robots et abus", () => {
  it("champ piège rempli : la même réponse, rien n'est écrit", async () => {
    const avant = await avecCave(caveA.id, (tx) => tx.select().from(reservations), b);
    expect(await reserverEnLigne(caveA, demande({ piege: "http://spam" }), ctx(unique()), b)).toEqual({ ok: true, jeton: null, issue: "confirmee" });
    expect(await avecCave(caveA.id, (tx) => tx.select().from(reservations), b)).toHaveLength(avant.length);
  });
  it("clé de soumission invalide, jeton absent, trop rapide, expiré", async () => {
    expect(await reserverEnLigne(caveA, demande({ cleSoumission: "" }), ctx(unique()), b)).toEqual({ ok: false, refus: "robot" });
    expect(await reserverEnLigne(caveA, demande({ jetonFormulaire: "" }), ctx(unique()), b)).toEqual({ ok: false, refus: "robot" });
    expect(await reserverEnLigne(caveA, demande({ jetonFormulaire: signerFormulaire(MAINTENANT, CLE) }), ctx(unique()), b)).toEqual({ ok: false, refus: "robot" });
    expect(await reserverEnLigne(caveA, demande({ jetonFormulaire: signerFormulaire(new Date(MAINTENANT.getTime() - 3 * 3_600_000), CLE) }), ctx(unique()), b)).toEqual({ ok: false, refus: "expire" });
  });
  it("3 par heure pour un même visiteur (réglage de la cave), puis de nouveau après la fenêtre ; une autre cave ne compte pas", async () => {
    const email = "presse@example.com";
    const essai = (maintenant: Date, cave = caveA, offreId = immediate) =>
      reserverEnLigne(cave, demande({ offreId, email, date: "2026-12-22", adultes: 1, jetonFormulaire: jeton(maintenant) }), ctx(unique(), maintenant), b);
    for (let i = 0; i < 3; i++) expect((await essai(MAINTENANT)).ok).toBe(true);
    expect(await essai(MAINTENANT)).toEqual({ ok: false, refus: "limite" });
    expect((await essai(MAINTENANT, caveB, offreB)).ok).toBe(true);
    expect((await essai(new Date(MAINTENANT.getTime() + 61 * 60_000))).ok).toBe(true);
    // Les tentatives sorties de la fenêtre sont effacées ; aucune adresse n'est gardée en clair.
    const t = await avecCave(caveA.id, (tx) => tx.select().from(tentativesEnLigne), b);
    expect(t.every((x) => x.le >= MAINTENANT)).toBe(true);
    expect(t.some((x) => x.cle.includes("presse"))).toBe(false);
  });
  it("même adresse IP au-delà de la limite de la cave", async () => {
    await avecCave(caveB.id, (tx) => tx.update(caves).set({ moduleMaxParAdresse: 2 }).where(eq(caves.id, caveB.id)), b);
    const cave = (await trouverCave("module-b", b))!;
    const essai = () => reserverEnLigne(cave, demande({ offreId: offreB, date: "2026-12-15", adultes: 1 }), ctx("198.51.100.7"), b);
    expect((await essai()).ok).toBe(true);
    expect((await essai()).ok).toBe(true);
    expect(await essai()).toEqual({ ok: false, refus: "limite" });
  });
  it("nom vide, e-mail faux", async () => {
    expect(await reserverEnLigne(caveA, demande({ nom: " " }), ctx(unique()), b)).toEqual({ ok: false, refus: "nom" });
    const groupes = `voyages/groupes${unique()}@example.com`;
    expect(await reserverEnLigne(caveA, demande({ email: groupes, date: "2026-12-16" }), ctx(unique()), b)).toMatchObject({ ok: true });
    expect(await avecCave(caveA.id, (tx) => tx.select().from(visiteurs).where(eq(visiteurs.email, groupes)), b)).toHaveLength(1);
    expect(await reserverEnLigne(caveA, demande({ email: "anna@" }), ctx(unique()), b)).toEqual({ ok: false, refus: "email" });
  });
});

describe("mode essai (D-064)", () => {
  it("les messages du module sont rendus dans la langue du visiteur, rien ne part", async () => {
    const res = await reserverEnLigne(caveA, demande({ offreId: parLaCave, date: "2026-12-16", heure: "14:00" }), ctx(unique()), b);
    if (!res.ok || !res.jeton) throw new Error();
    let envois = 0;
    await envoyerPourCave(caveA, { maintenant: MAINTENANT, config: { mode: "essai", adressesTest: [], cle: null, expediteur: null }, envoyer: async () => { envois++; return { id: null }; } }, b);
    expect(envois).toBe(0);
    const r = await reservationPar(res.jeton);
    expect(r.messages[0]).toMatchObject({ type: "demande_recue", etat: "simule" });
    const [alerte] = await avecCave(caveA.id, (tx) => tx.select().from(messagesCave).where(and(eq(messagesCave.reservationId, r.id))), b);
    expect(alerte.sujet).toMatch(/^Nouvelle demande en ligne/);
  });
});

it.each(["immediate", "par_la_cave"])("deux envois simultanés rendent le même lien, même au plafond (%s)", async (confirmation) => {
  const cave = { ...await nouvelleCave("double-" + confirmation.replaceAll("_", "-")), moduleMaxParVisiteur: 1 };
  const offreId = await offre(cave, { confirmation });
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const d = demande({ offreId, cleSoumission: crypto.randomUUID() });
  const [a, z] = await Promise.all([reserverEnLigne(cave, d, ctx(), b), reserverEnLigne(cave, d, ctx(), b)]);
  expect(a).toMatchObject({ ok: true, jeton: expect.any(String), issue: confirmation === "immediate" ? "confirmee" : "demande" });
  expect(z).toEqual(a);
  // Retour aux coordonnées après un nouveau rendu serveur et un nouveau jeton anti-robot.
  const retour = new Date(MAINTENANT.getTime() + 60_000);
  const renvoi = { ...d, formulaire: d.cleSoumission, cleSoumission: crypto.randomUUID(), jetonFormulaire: jeton(retour) };
  expect(await reserverEnLigne(cave, renvoi, ctx(undefined, retour), b)).toEqual(a);
  expect(await reserverEnLigne(cave, { ...renvoi, nom: "Bruno" }, ctx(undefined, retour), b)).toEqual({ ok: false, refus: "limite" });
  expect(await avecCave(cave.id, tx => tx.select().from(messagesVisiteur), b)).toHaveLength(1);
  expect(await avecCave(cave.id, tx => tx.select().from(messagesCave), b)).toHaveLength(1);
  expect(await avecCave(cave.id, (tx) => tx.select().from(reservations), b)).toHaveLength(1);
  expect(await avecCave(cave.id, (tx) => tx.select().from(tentativesEnLigne), b)).toHaveLength(2);
});

it.each([
  ["bruno", { nom: "Bruno", email: "bruno@example.com" }],
  ["correction", { email: "anna-corrigee@example.com" }],
  ["annulation", {}],
] as const)("retour aux coordonnées : %s donne une nouvelle réservation puis retrouve son propre lien", async (cas, changements) => {
  const cave = await nouvelleCave("retour-" + cas);
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const d = demande({ offreId });
  const a = await reserverEnLigne(cave, d, ctx(), b);
  if (!a.ok || !a.jeton) throw new Error("Confirmation attendue");
  if (cas === "annulation") {
    await avecCave(cave.id, tx => tx.update(reservations).set({ statut: "annulee_visiteur" }).where(eq(reservations.jeton, a.jeton!)), b);
  }
  const retour = { ...d, ...changements };
  const z = await reserverEnLigne(cave, retour, ctx(), b);
  expect(z).toMatchObject({ ok: true, issue: "confirmee", jeton: expect.any(String) });
  expect(z).not.toEqual(a);
  expect(await reserverEnLigne(cave, retour, ctx(), b)).toEqual(z);
  const lignes = await avecCave(cave.id, tx => tx.select({ jeton: reservations.jeton, email: visiteurs.email, nom: visiteurs.nom })
    .from(reservations).innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId)), b);
  expect(lignes).toHaveLength(2);
  expect(lignes).toContainEqual({ jeton: z.ok && z.jeton, email: retour.email, nom: retour.nom });
  expect(await avecCave(cave.id, tx => tx.select().from(messagesVisiteur), b)).toHaveLength(2);
});

it("deux formulaires simultanés avec la même clé : un seul succès et un refus propre", async () => {
  const cave = await nouvelleCave("collision-soumission");
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const cleSoumission = crypto.randomUUID();
  // Les deux lectures doivent avoir vu une clé libre, quel que soit le rythme de Postgres.
  const verrouiller = limites.verrouiller;
  const attente = Promise.withResolvers<void>();
  let lectures = 0;
  const espion = vi.spyOn(limites, "verrouiller").mockImplementation(async (tx, categorie, cle) => {
    if (categorie === "module-email") {
      if (++lectures === 2) attente.resolve();
      await attente.promise;
    }
    await verrouiller(tx, categorie, cle);
  });
  try {
    const resultats = await Promise.all([1, 2].map(i => reserverEnLigne(cave,
      demande({ offreId, cleSoumission, formulaire: crypto.randomUUID() }), ctx("192.0.2." + i), b)));
    expect(resultats.filter(r => r.ok)).toHaveLength(1);
    expect(resultats).toContainEqual({ ok: false, refus: "robot" });
    expect(await avecCave(cave.id, tx => tx.select().from(reservations), b)).toHaveLength(1);
    expect(await avecCave(cave.id, tx => tx.select().from(visiteurs), b)).toHaveLength(1);
    expect(await avecCave(cave.id, tx => tx.select().from(messagesVisiteur), b)).toHaveLength(1);
  } finally {
    attente.resolve();
    espion.mockRestore();
  }
});

it.each(["ip", "email"])("le plafond par %s tient sous les envois simultanés", async (par) => {
  const cave = { ...await nouvelleCave("plafond-" + par), moduleMaxParVisiteur: 1, moduleMaxParAdresse: 1 };
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const resultats = await Promise.all([1, 2, 3].map((i) => reserverEnLigne(cave,
    demande({ offreId, cleSoumission: crypto.randomUUID(), email: (par === "ip" ? i : 1) + "@example.com" }),
    ctx("192.0.2." + (par === "ip" ? 1 : i)), b)));
  expect(resultats.filter((r) => r.ok)).toHaveLength(1);
  expect(resultats.filter((r) => !r.ok && r.refus === "limite")).toHaveLength(2);
});

it.each(["meme", "distinctes", "saisie"])("20 paires sans interblocage, offres ou canal : %s", async (cas) => {
  const cave = await nouvelleCave("concurrence-" + cas);
  const offreId = await offre(cave);
  const autre = cas === "distinctes" ? await offre(cave, { titre: "Visite" }) : offreId;
  const jours = [1, 2, 3, 4, 5, 6, 7];
  await ajouterHoraires(cave.id, offreId, jours, "10:00", b);
  if (autre !== offreId) await ajouterHoraires(cave.id, autre, jours, "10:00", b);
  for (let i = 0; i < 20; i++) {
    const date = "2026-12-" + (10 + i);
    const a = demande({ offreId, date });
    const z = demande({ offreId: autre, date });
    const [premier, second] = await Promise.all([
      reserverEnLigne(cave, a, ctx("192.0.2." + i), b),
      cas === "saisie"
        ? creerReservation(cave, { ...z, contact: z.email, canal: "telephone", forcer: false }, MAINTENANT, b)
        : reserverEnLigne(cave, z, ctx("198.51.100." + i), b),
    ]);
    expect(premier).toMatchObject({ ok: true, issue: "confirmee" });
    expect(second).toMatchObject(cas === "saisie" ? { id: expect.any(String) } : { ok: true, issue: "confirmee" });
  }
  expect(await avecCave(cave.id, (tx) => tx.select().from(reservations), b)).toHaveLength(40);
}, 60_000);

describe("E4.7 — « Nouvelle » (PR F de mvp-suite)", () => {
  const etat = async (cave: Cave, id: string) => (await lireReservation(cave.id, id, b))!;
  async function caveAvecUne(slug: string, m: Record<string, unknown> = {}) {
    const cave = await nouvelleCave(slug);
    const offreId = await offre(cave, m);
    await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
    expect(await reserverEnLigne(cave, demande({ offreId }), ctx("192.0.2." + unique()), b)).toMatchObject({ ok: true });
    const [r] = await avecCave(cave.id, (tx) => tx.select().from(reservations), b);
    return { cave, offreId, id: r.id };
  }

  it("du site : nouvelle dans la liste, l'agenda et Aujourd'hui ; la première ouverture l'éteint, et sa date reste", async () => {
    const { cave, id } = await caveAvecUne("vue-site");
    const partout = async () => [
      (await chargerListe(cave.id, { filtre: "avenir" }, MAINTENANT, "2026-12-01", b)).lignes[0],
      (await chargerCalendrier(cave.id, b, { reservationsDes: [MARDI] })).reservations[0],
      (await lireJournee(cave.id, MARDI, b, MAINTENANT)).invites[0],
    ].map(estNouvelle);
    expect(await partout()).toEqual([true, true, true]);
    const avant = await etat(cave, id);
    expect((await Promise.all([marquerVue(cave.id, id, b), marquerVue(cave.id, id, b)])).sort()).toEqual([false, true]);
    const apres = await etat(cave, id);
    expect(apres.vueLe).toBeInstanceOf(Date);
    // Ouvrir la fiche ne périme pas un formulaire déjà ouvert.
    expect(apres.modifieeLe).toEqual(avant.modifieeLe);
    expect(await marquerVue(cave.id, id, b)).toBe(false);
    expect((await etat(cave, id)).vueLe).toEqual(apres.vueLe);
    expect(await partout()).toEqual([false, false, false]);
  });

  it("une autre cave ne peut pas l'éteindre ; un identifiant faux ne fait rien", async () => {
    const { cave, id } = await caveAvecUne("vue-cloison");
    expect(await marquerVue(caveB.id, id, b)).toBe(false);
    expect(await marquerVue(cave.id, "pas-un-id", b)).toBe(false);
    expect((await etat(cave, id)).vueLe).toBeNull();
  });

  it("saisie par la cave : jamais nouvelle ; à payer ou annulée : pas de pastille, et rien ne se marque pendant le paiement", async () => {
    const { cave, offreId, id } = await caveAvecUne("vue-statuts");
    const saisie = await creerReservation(cave, { ...demande({ offreId }), contact: "", canal: "telephone", forcer: false }, MAINTENANT, b);
    expect(estNouvelle(await etat(cave, saisie.id))).toBe(false);
    for (const statut of ["a_payer", "annulee_visiteur"] as const) {
      await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut }).where(eq(reservations.id, id)), b);
      expect(estNouvelle(await etat(cave, id))).toBe(false);
    }
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "a_payer" }).where(eq(reservations.id, id)), b);
    expect(await marquerVue(cave.id, id, b)).toBe(false);
    // Payée ensuite : elle est bien nouvelle.
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "confirmee" }).where(eq(reservations.id, id)), b);
    expect(estNouvelle(await etat(cave, id))).toBe(true);
  });

  it("pointée « Arrivé » avant d'être ouverte : plus de pastille, mais sa première ouverture se note", async () => {
    const { cave, id } = await caveAvecUne("vue-venue");
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "venue" }).where(eq(reservations.id, id)), b);
    expect(estNouvelle(await etat(cave, id))).toBe(false);
    expect(await marquerVue(cave.id, id, b)).toBe(true);
    expect((await etat(cave, id)).vueLe).toBeInstanceOf(Date);
  });

  it("une demande confirmée depuis la liste, sans ouvrir la fiche, n'est plus nouvelle", async () => {
    const { cave, id } = await caveAvecUne("vue-demande", { confirmation: "par_la_cave" });
    expect(estNouvelle(await etat(cave, id))).toBe(true);
    await confirmerDemande(cave.id, id, b);
    expect(estNouvelle(await etat(cave, id))).toBe(false);
  });

  it("migration 0027 : les réservations d'avant sont marquées dans chaque cave, sous un rôle sans passe-droit", async () => {
    const une = await caveAvecUne("vue-migration-1");
    const deux = await caveAvecUne("vue-migration-2");
    const texte = readFileSync("src/db/migrations/0027_reservation_vue.sql", "utf8");
    const reprise = texte.split("--> statement-breakpoint").filter((x) => !/ALTER TABLE|lock_timeout/.test(x));
    expect(reprise.join("")).toContain("SET LOCAL ROLE encave_app");
    const [{ rolbypassrls, rolsuper }] = (await b.execute(sql`select rolbypassrls, rolsuper from pg_roles where rolname = 'encave_app'`)).rows as { rolbypassrls: boolean; rolsuper: boolean }[];
    expect([rolbypassrls, rolsuper]).toEqual([false, false]);
    await b.transaction(async (tx) => {
      for (const x of reprise) await tx.execute(sql.raw(x));
    });
    for (const { cave, id } of [une, deux]) {
      const r = await etat(cave, id);
      expect(r.vueLe).toEqual(r.creeeLe);
      expect(estNouvelle(r)).toBe(false);
    }
  });
});
