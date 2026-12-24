// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, demandes, journal, messagesVisiteur, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { creerReservation, marquerPresence, SaisieReservationRefusee, type NouvelleReservation } from "./reservations";
import { ajouterSansReservation, lireJournee, noterApresVisite } from "./jour";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { MESSAGES_JOUR, REGLES_SUIVI } from "@/domaine/jour/regles";

let b: Base;
let fermer: () => Promise<void>;
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const MARDI = "2026-12-08";

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: `Cave ${slug}`, adresse: "Chemin des Murets 3, 1926 Fully", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function degustation(cave: Cave, m: Record<string, unknown> = {}) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation des cépages", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "4", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [], ...m,
  });
  const id = await creerOffre(cave, s, b);
  expect(await publierOffre(cave, id, ["de", "en"], b)).toEqual({ ok: true });
  await ajouterHoraires(cave.id, id, [2, 3, 4, 5, 6], "10:00", b);
  return id;
}

const saisie = (offreId: string, m: Partial<NouvelleReservation> = {}): NouvelleReservation => ({
  offreId, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Katrin Weber",
  contact: "katrin@test.ch", langue: "de", canal: "telephone", remarques: "Allergie aux noix", options: [], forcer: false, ...m,
});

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
afterAll(async () => {
  await fermer();
});

describe("E7.1 — la liste du jour", () => {
  it("les réservations du jour par heure, sans les annulées ; ce qui attend la cave ; une autre cave ne voit rien", async () => {
    const cave = await nouvelleCave("jour");
    const o = await degustation(cave);
    await creerReservation(cave, saisie(o), MAINTENANT, b);
    await creerReservation(cave, saisie(o, { date: "2026-12-09", nom: "Autre jour", contact: "autre@test.ch" }), MAINTENANT, b);
    await avecCave(cave.id, (tx) => tx.insert(demandes).values({ caveId: cave.id, canal: "email", expediteurContact: "x@test.ch", texte: "Bonjour", etat: "a_la_main", langue: "fr" }), b);

    const j = await lireJournee(cave.id, MARDI, b);
    expect(j.invites.map((i) => [i.heure, i.nom, i.langue, i.adultes, i.remarques])).toEqual([["10:00", "Katrin Weber", "de", 2, "Allergie aux noix"]]);
    expect(j.prochaine).toBeUndefined();
    const veille = await lireJournee(cave.id, "2026-12-07", b);
    expect(veille.prochaine).toMatchObject({ date: MARDI, heure: "10:00", nom: "Katrin Weber", personnes: 2 });
    expect(j.offres.map((x) => x.id)).toEqual([o]);
    expect(j.demandes).toBe(1);
    expect(j.aTraiter).toEqual([]);

    const autre = await nouvelleCave("jour-autre");
    const vide = await lireJournee(autre.id, MARDI, b);
    expect([vide.invites, vide.offres, vide.demandes]).toEqual([[], [], 0]);
  });
});

describe("E7.3 — la note après la visite", () => {
  it("seulement une fois l'arrivée ou l'absence cochée ; bornée ; tracée ; jamais envoyée", async () => {
    const cave = await nouvelleCave("note");
    const o = await degustation(cave);
    const r = await creerReservation(cave, saisie(o), MAINTENANT, b);
    expect(await refus(noterApresVisite(cave.id, r.id, "Trop tôt", b))).toBe(MESSAGES_JOUR.noteAvant);
    await marquerPresence(cave.id, r.id, "venue", MARDI, b);
    expect(await refus(noterApresVisite(cave.id, r.id, "x".repeat(REGLES_SUIVI.noteMax + 1), b))).toBe(MESSAGES_JOUR.noteLongue);
    await noterApresVisite(cave.id, r.id, "  A aimé la Petite Arvine, 6 bouteilles.  ", b);
    const [ligne] = await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, r.id)), b);
    expect(ligne.noteApres).toBe("A aimé la Petite Arvine, 6 bouteilles.");
    const traces = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, r.id)), b);
    expect(traces.map((t) => t.action)).toContain("note_apres");
    const messages = await avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, r.id)), b);
    expect(messages.map((m) => m.type)).toEqual(["confirmation"]);

    const autre = await nouvelleCave("note-autre");
    expect(await refus(noterApresVisite(autre.id, r.id, "Intrus", b))).toBeTruthy();
  });
});

describe("E7.6 — visiteurs sans réservation", () => {
  it("ajoutés et venus d'emblée, même sur un créneau plein ou passé ; nom par défaut ; aucun message", async () => {
    const cave = await nouvelleCave("passage");
    const o = await degustation(cave);
    await creerReservation(cave, saisie(o, { adultes: 4 }), MAINTENANT, b);
    // Le créneau de 10:00 est plein (4 sur 4) : la cave accueille quand même, après l'heure.
    const { id } = await ajouterSansReservation(cave, { offreId: o, date: MARDI, heure: "10:00", personnes: 3, nom: "", langue: "en" }, b);
    const j = await lireJournee(cave.id, MARDI, b);
    const passage = j.invites.find((i) => i.id === id)!;
    expect([passage.nom, passage.statut, passage.adultes, passage.langue, passage.montantCentimes]).toEqual([REGLES_SUIVI.nomSansReservation, "venue", 3, "en", 7500]);
    const messages = await avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, id)), b);
    expect(messages).toEqual([]);
    expect(await refus(ajouterSansReservation(cave, { offreId: o, date: MARDI, heure: "10:00", personnes: REGLES_SUIVI.sansReservationMax + 1, nom: "", langue: "fr" }, b))).toBe(MESSAGES_JOUR.personnes);
    expect(await refus(ajouterSansReservation(cave, { offreId: o, date: MARDI, heure: "10:00", personnes: 2, nom: "", langue: "it" }, b))).toBeTruthy();
    const autre = await nouvelleCave("passage-autre");
    expect(await refus(ajouterSansReservation(autre, { offreId: o, date: MARDI, heure: "10:00", personnes: 2, nom: "", langue: "fr" }, b))).toBeTruthy();
  });
});
