// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, demandes, journal, messagesVisiteur, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires, chargerCalendrier } from "./calendrier";
import { annulerReservation, chargerListe, creerReservation, doublonsPossibles, listerVisiteurs, marquerPresence, modifierVisiteur, PremierEnvoiArrive, SaisieReservationRefusee, type NouvelleReservation } from "./reservations";
import { ajouterSansReservation, lireJournee, noterApresVisite, reglerMessage } from "./jour";
import { lireExportReservations, lireExportVisiteurs } from "./export-donnees";
import { envoyerPourCave } from "./notifications";
import { lireOuverture } from "./premiers-pas";
import { configEnvoi, TENTATIVES_MAX } from "@/domaine/notifications/regles";
import type { EtatEnvoi } from "@/domaine/notifications/choix";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { compteEncore, MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { MESSAGES_JOUR, REGLES_SUIVI } from "@/domaine/jour/regles";
import { heureParlee } from "@/domaine/calendrier/format";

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
    expect(veille.prochaine).toMatchObject({ id: expect.any(String), date: MARDI, heure: "10:00", nom: "Katrin Weber", personnes: 2 });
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

  it("renvoyés après une coupure : comptés une fois, même partis en même temps ; un autre groupe est refusé une fois, avec le premier", async () => {
    const cave = await nouvelleCave("passage-coupure");
    const o = await degustation(cave);
    const cle = crypto.randomUUID();
    const s = { offreId: o, date: MARDI, heure: "10:00", personnes: 3, nom: "Couple $& de Berne", langue: "de", cleSoumission: cle };
    const [un, deux] = await Promise.all([ajouterSansReservation(cave, s, b), ajouterSansReservation(cave, s, b)]);
    expect(deux.id).toBe(un.id);
    const compter = async () => (await lireJournee(cave.id, MARDI, b)).invites.length;
    expect(await compter()).toBe(1);
    const e = await ajouterSansReservation(cave, { ...s, personnes: 5 }, b).catch((x) => x);
    expect(e).toBeInstanceOf(PremierEnvoiArrive);
    expect([e.reservationId, e.message]).toEqual([un.id, MESSAGES_JOUR.premierEnvoi.replace("{groupe}", () => `Couple $& de Berne, 3 personnes, ${heureParlee("10:00")}`)]);
    expect(await compter()).toBe(1);
    // Un collègue corrige le groupe entre-temps : renvoyé tel quel, c'est toujours le même.
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ adultes: 4, heure: "11:00" }).where(eq(reservations.id, un.id)), b);
    expect((await ajouterSansReservation(cave, s, b)).id).toBe(un.id);
    expect(await compter()).toBe(1);
    await ajouterSansReservation(cave, { ...s, personnes: 5, cleSoumission: crypto.randomUUID() }, b);
    expect(await compter()).toBe(2);
    expect(await refus(ajouterSansReservation(cave, { ...s, cleSoumission: "x" }, b))).toBe(MESSAGES_RESERVATION.action);
    // La clé d'une cave ne dit rien à une autre.
    const autre = await nouvelleCave("passage-coupure-autre");
    const chezElle = await ajouterSansReservation(autre, { ...s, offreId: await degustation(autre) }, b);
    expect(chezElle.id).not.toBe(un.id);
  });
});

describe("Pilote, point 4 — les messages non partis dans « À faire »", () => {
  const TEST = configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.test", EMAILS_ADRESSES_TEST: "essai@test.ch" });
  const JOUR = "2026-12-03";
  const LE_JOUR = new Date(`${JOUR}T08:00:00Z`);

  /** Une réservation dont la confirmation est dans cet état. */
  async function avecMessage(cave: Cave, offreId: string, etat: EtatEnvoi, m: Partial<NouvelleReservation> = {}) {
    const { id } = await creerReservation(cave, saisie(offreId, m), MAINTENANT, b);
    await avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set({ etat, tentatives: TENTATIVES_MAX, erreur: etat === "echec" ? "Refus." : null }).where(eq(messagesVisiteur.reservationId, id)), b);
    return id;
  }
  const messages = (cave: Cave, reservationId: string) => avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, reservationId)), b);
  const visiteurDe = async (cave: Cave, id: string) => (await avecCave(cave.id, (tx) => tx.select({ v: reservations.visiteurId }).from(reservations).where(eq(reservations.id, id)), b))[0].v;
  const nonPartis = async (cave: Cave, maintenant = LE_JOUR) => (await lireJournee(cave.id, JOUR, b, maintenant)).nonPartis;
  /** Lance l'envoi et rend les sujets partis. */
  async function envoyer(cave: Cave, maintenant = LE_JOUR) {
    const partis: string[] = [];
    await envoyerPourCave(cave, { maintenant, config: TEST, adresse: "https://encave.test", envoyer: async (e) => (partis.push(e.sujet), { id: null }) }, b);
    return partis;
  }

  it("une visite dans 5 jours y est, celle d'hier non ; une autre cave ne voit rien", async () => {
    const cave = await nouvelleCave("np-dates");
    const o = await degustation(cave);
    await avecMessage(cave, o, "echec", { nom: "Jean Rey", contact: "jean@test.ch" });
    await avecMessage(cave, o, "echec", { nom: "Hier", contact: "hier@test.ch", date: "2026-12-02" });
    expect(await nonPartis(cave)).toMatchObject([{ type: "confirmation", nom: "Jean Rey", date: MARDI, heure: "10:00" }]);
    expect(await nonPartis(await nouvelleCave("np-dates-b"))).toEqual([]);
  });

  it("une visite d'aujourd'hui y reste jusqu'à son heure", async () => {
    const cave = await nouvelleCave("np-heure");
    await avecMessage(cave, await degustation(cave), "echec", { date: JOUR });
    expect(await nonPartis(cave, new Date(`${JOUR}T08:59:00Z`))).toHaveLength(1);
    expect(await nonPartis(cave, new Date(`${JOUR}T09:01:00Z`))).toEqual([]);
  });

  it.each(["simule", "envoye", "bloque", "a_envoyer"] as const)("un message « %s » n'y est pas", async (etat) => {
    const cave = await nouvelleCave(`np-${etat.replace("_", "-")}`);
    await avecMessage(cave, await degustation(cave), etat);
    expect(await nonPartis(cave)).toEqual([]);
  });

  it("une visite annulée : le message d'annulation y est, plus la confirmation", async () => {
    const cave = await nouvelleCave("np-annulee");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    await annulerReservation(cave.id, id, "Cave fermée ce jour-là", "", b, MAINTENANT);
    await avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set({ etat: "echec", tentatives: TENTATIVES_MAX }).where(eq(messagesVisiteur.type, "annulation")), b);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["annulation"]);
  });

  it("e-mail corrigé : la ligne part et le message est repris, mais jamais pour une visite passée", async () => {
    const cave = await nouvelleCave("np-corrige");
    const o = await degustation(cave);
    const avenir = await avecMessage(cave, o, "echec");
    const passee = await avecMessage(cave, o, "echec", { date: "2026-12-02" });
    const v = await visiteurDe(cave, avenir);
    const fiche = { nom: "Katrin Weber", email: "katrin@test.ch", telephone: "", langue: "de" };
    // Le même e-mail, ou un e-mail retiré : rien ne repart, la ligne reste.
    await modifierVisiteur(cave.id, v, { ...fiche, telephone: "079 555 66 77" }, b, LE_JOUR);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "" }, b, LE_JOUR);
    expect(await nonPartis(cave)).toHaveLength(1);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "k.weber@test.ch" }, b, LE_JOUR);
    expect(await nonPartis(cave)).toEqual([]);
    expect(await envoyer(cave)).toHaveLength(1);
    expect((await messages(cave, avenir))[0]).toMatchObject({ etat: "envoye", destinataire: "k.weber@test.ch", tentatives: 2 });
    expect((await messages(cave, passee))[0]).toMatchObject({ etat: "echec", tentatives: TENTATIVES_MAX });
  });

  it("e-mail corrigé avant la visite, envoi manqué : la tâche du soir ne l'envoie pas après la visite", async () => {
    const cave = await nouvelleCave("np-manque");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    await avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set({ tenteLe: MAINTENANT }), b);
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "k.weber@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave, new Date("2027-12-01T18:00:00Z"))).toEqual([]);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("demande confirmée avant que l'e-mail soit corrigé : seule la confirmation part, pas l'accusé ni le prix", async () => {
    const cave = await nouvelleCave("np-contredit");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    await avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values((["demande_recue", "devis"] as const).map((type) => ({ caveId: cave.id, reservationId: id, type, langue: "de" as const, etat: "echec" as const, tentatives: TENTATIVES_MAX }))), b);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["confirmation"]);
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "k.weber@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
    expect(Object.fromEntries((await messages(cave, id)).map((m) => [m.type, m.etat]))).toEqual({ confirmation: "envoye", demande_recue: "echec", devis: "echec" });
  });

  it.each([["a_chiffrer", "demande_recue"], ["envoye", "devis"]] as const)("demande en attente, prix « %s » : c'est « %s » qui compte", async (devis, type) => {
    const cave = await nouvelleCave(`np-prix-${devis.replace("_", "-")}`);
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    await avecCave(cave.id, async (tx) => {
      await tx.update(reservations).set({ statut: "demandee", devis }).where(eq(reservations.id, id));
      await tx.insert(messagesVisiteur).values((["demande_recue", "devis"] as const).map((t) => ({ caveId: cave.id, reservationId: id, type: t, langue: "de" as const, etat: "echec" as const, tentatives: TENTATIVES_MAX })));
    }, b);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual([type]);
  });

  it.each([["echec", 1], ["envoye", 0]] as const)("prix refait : l'ancien ne part plus, que le nouveau soit « %s »", async (etat, attendus) => {
    const cave = await nouvelleCave(`np-refait-${etat}`);
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    await avecCave(cave.id, async (tx) => {
      await tx.update(reservations).set({ statut: "demandee", devis: "envoye" }).where(eq(reservations.id, id));
      const prix = (centimes: number, e: EtatEnvoi, creeLe: string) => ({ caveId: cave.id, reservationId: id, type: "devis" as const, langue: "de" as const, etat: e, tentatives: 1, details: { prixCentimes: centimes, montantCentimes: centimes * 2 }, creeLe: new Date(creeLe) });
      await tx.insert(messagesVisiteur).values([prix(5000, "echec", "2026-12-01T10:00:00Z"), prix(6000, etat, "2026-12-01T11:00:00Z")]);
    }, b);
    expect(await nonPartis(cave)).toHaveLength(attendus);
    expect(await envoyer(cave)).toHaveLength(attendus);
    const [ancien] = (await messages(cave, id)).filter((m) => (m.details as { prixCentimes?: number }).prixCentimes === 5000);
    expect(ancien.etat).toBe("echec");
  });

  it("visite déplacée deux fois : seul le dernier changement reste à faire et repart", async () => {
    const cave = await nouvelleCave("np-deplacee");
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    await avecCave(cave.id, async (tx) => {
      const change = (de: string, vers: string, creeLe: string) => ({ caveId: cave.id, reservationId: id, type: "modification" as const, langue: "de" as const, etat: "echec" as const, tentatives: TENTATIVES_MAX, details: { de, vers, heure: "10:00" }, creeLe: new Date(creeLe) });
      await tx.insert(messagesVisiteur).values([change("2026-12-10", "2026-12-12", "2026-12-01T10:00:00Z"), change("2026-12-12", "2026-12-15", "2026-12-01T11:00:00Z")]);
    }, b);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["modification"]);
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "k.weber@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
    const etats = (await messages(cave, id)).filter((m) => m.type === "modification").map((m) => [(m.details as { vers: string }).vers, m.etat]);
    expect(Object.fromEntries(etats)).toEqual({ "2026-12-12": "echec", "2026-12-15": "envoye" });
  });

  it("e-mail retiré, puis nouveau changement : le premier reste à faire et repart quand le bon e-mail arrive", async () => {
    const cave = await nouvelleCave("np-sans-adresse");
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    const change = (etat: EtatEnvoi, tentatives: number, creeLe: string) =>
      avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId: id, type: "modification", langue: "de", etat, tentatives, creeLe: new Date(creeLe) }), b);
    await change("echec", TENTATIVES_MAX, "2026-12-01T10:00:00Z");
    const v = await visiteurDe(cave, id);
    const fiche = { nom: "Katrin Weber", telephone: "079 555 66 77", langue: "de" };
    await modifierVisiteur(cave.id, v, { ...fiche, email: "" }, b, LE_JOUR);
    await change("a_envoyer", 0, "2026-12-01T11:00:00Z");
    expect(await envoyer(cave)).toEqual([]);
    expect((await messages(cave, id)).filter((m) => m.type === "modification").map((m) => m.etat).sort()).toEqual(["bloque", "echec"]);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["modification"]);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "k.weber@test.ch" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("« C'est réglé » sur le dernier de deux changements : l'ancien ne revient pas", async () => {
    const cave = await nouvelleCave("np-regle-dernier");
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    await avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values(["10", "11"].map((h) => ({ caveId: cave.id, reservationId: id, type: "modification" as const, langue: "de" as const, etat: "echec" as const, tentatives: TENTATIVES_MAX, creeLe: new Date(`2026-12-01T${h}:00:00Z`) }))), b);
    const [ligne] = await nonPartis(cave);
    await reglerMessage(cave.id, ligne.id, b);
    expect(await nonPartis(cave)).toEqual([]);
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "k.weber@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave)).toEqual([]);
  });

  it("visite déplacée après un rappel en échec : l'ancien rappel n'est plus à faire et ne repart pas", async () => {
    const cave = await nouvelleCave("np-rappel");
    const id = await avecMessage(cave, await degustation(cave), "envoye");
    const [{ date }] = await avecCave(cave.id, (tx) => tx.select({ date: reservations.date }).from(reservations).where(eq(reservations.id, id)), b);
    const rappel = (jour: string) => avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId: id, type: "rappel", langue: "de", etat: "echec", tentatives: TENTATIVES_MAX, details: { date: jour } }), b);
    await rappel("2026-12-04");
    expect(await nonPartis(cave)).toEqual([]);
    await rappel(date);
    expect(await nonPartis(cave)).toHaveLength(1);
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "k.weber@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("e-mail corrigé puis retiré avant l'envoi : le message revient dans « À faire », puis part avec le bon e-mail", async () => {
    const cave = await nouvelleCave("np-corrige-retire");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    const v = await visiteurDe(cave, id);
    const fiche = { nom: "Katrin Weber", telephone: "079 555 66 77", langue: "de" };
    await modifierVisiteur(cave.id, v, { ...fiche, email: "k.weber@test.ch" }, b, LE_JOUR);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "" }, b, LE_JOUR);
    expect(await envoyer(cave)).toEqual([]);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["confirmation"]);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "katrin@test.ch" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("e-mail retiré après un premier échec : la ligne reste, puis le bon e-mail relance le message", async () => {
    const cave = await nouvelleCave("np-retire");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    await avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set({ tentatives: 1 }), b);
    const v = await visiteurDe(cave, id);
    const fiche = { nom: "Katrin Weber", telephone: "", langue: "de" };
    await modifierVisiteur(cave.id, v, { ...fiche, email: "" }, b, LE_JOUR);
    expect(await envoyer(cave)).toEqual([]);
    expect(await nonPartis(cave)).toHaveLength(1);
    await modifierVisiteur(cave.id, v, { ...fiche, email: "k.weber@test.ch" }, b, LE_JOUR);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("un remboursement non annoncé reste à faire, même après la visite", async () => {
    const cave = await nouvelleCave("np-rembourse");
    const id = await avecMessage(cave, await degustation(cave), "envoye", { date: "2026-12-02" });
    await avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId: id, type: "remboursement", langue: "de", etat: "echec", tentatives: TENTATIVES_MAX }), b);
    await avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId: id, type: "annulation", langue: "de", etat: "echec", tentatives: TENTATIVES_MAX, details: { remboursementId: crypto.randomUUID() }, creeLe: new Date("2030-01-01") }), b);
    expect((await nonPartis(cave)).map((m) => m.type)).toEqual(["remboursement", "annulation"]);
  });

  it("un premier échec n'est plus repris une fois la visite passée", async () => {
    const cave = await nouvelleCave("np-passee");
    const id = await avecMessage(cave, await degustation(cave), "echec", { date: "2026-12-02" });
    await avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set({ tentatives: 1 }), b);
    expect(await envoyer(cave)).toEqual([]);
    expect((await messages(cave, id))[0].etat).toBe("echec");
  });

  it("un merci en échec est repris après la visite : c'est son moment", async () => {
    const cave = await nouvelleCave("np-merci");
    const id = await avecMessage(cave, await degustation(cave), "envoye", { date: "2026-12-02" });
    await avecCave(cave.id, (tx) => tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId: id, type: "remerciement", langue: "de", etat: "echec", tentatives: 1 }), b);
    expect(await nonPartis(cave)).toEqual([]);
    expect(await envoyer(cave)).toHaveLength(1);
  });

  it("« C'est réglé » : la ligne part, le message n'est jamais repris, même si l'e-mail est corrigé", async () => {
    const cave = await nouvelleCave("np-regle");
    const id = await avecMessage(cave, await degustation(cave), "echec");
    const [m] = await nonPartis(cave);
    await reglerMessage(cave.id, m.id, b);
    expect(await nonPartis(cave)).toEqual([]);
    expect((await messages(cave, id))[0]).toMatchObject({ etat: "bloque", erreur: "Prévenu par la cave." });
    await modifierVisiteur(cave.id, await visiteurDe(cave, id), { nom: "Katrin Weber", email: "autre@test.ch", telephone: "", langue: "de" }, b, LE_JOUR);
    expect(await envoyer(cave)).toEqual([]);
    const traces = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b);
    expect(traces.map((t) => t.action)).toContain("message_regle");
    // Touché deux fois : la même réponse.
    await reglerMessage(cave.id, m.id, b);
  });

  it("« C'est réglé » : refusé depuis une autre cave, sur un message parti ou un identifiant mal formé", async () => {
    const cave = await nouvelleCave("np-refus");
    const o = await degustation(cave);
    const id = await avecMessage(cave, o, "echec");
    const parti = await avecMessage(cave, o, "envoye", { date: "2026-12-09" });
    const autre = await nouvelleCave("np-refus-b");
    expect(await refus(reglerMessage(autre.id, (await messages(cave, id))[0].id, b))).toBe(MESSAGES_JOUR.messageRegle);
    expect(await refus(reglerMessage(cave.id, (await messages(cave, parti))[0].id, b))).toBe(MESSAGES_JOUR.messageRegle);
    expect(await refus(reglerMessage(cave.id, "x", b))).toBe(MESSAGES_JOUR.messageRegle);
    expect((await messages(cave, id))[0].etat).toBe("echec");
  });
});

it("un paiement en ligne abandonné n'est plus attendu : page du jour, à venir, agenda, dernière visite", async () => {
  const cave = await nouvelleCave("jour-impaye");
  const o = await degustation(cave);
  const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
  const tenue = (d: Date) => avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "a_payer", tenueJusquAu: d }).where(eq(reservations.id, id)), b);
  const vus = async () => {
    const maintenant = new Date();
    const avenir = await chargerListe(cave.id, { filtre: "toutes" }, maintenant, MARDI, b);
    const agenda = await chargerCalendrier(cave.id, b, { reservationsDes: [MARDI] });
    const derniere = [(await listerVisiteurs(cave.id, "", b))[0].derniere, (await lireExportVisiteurs(cave.id, b))[0].derniere];
    return [...derniere, agenda.reservations.length, (await lireJournee(cave.id, MARDI, b)).invites.length, avenir.lignes.length, avenir.lignes.filter((l) => compteEncore(l, maintenant)).length];
  };
  // Le compteur « à venir » et le fichier exporté lisent le délai chacun de leur côté.
  const compteurEtExport = async (maintenant: Date) => [(await chargerListe(cave.id, { filtre: "avenir" }, maintenant, "2026-12-01", b)).aVenir, (await lireExportReservations(cave.id, b))[0].tenueJusquAu];
  const delai = new Date(MAINTENANT.getTime() + 60_000);
  await tenue(delai);
  expect(await compteurEtExport(MAINTENANT)).toEqual([1, delai]);
  expect(await compteurEtExport(new Date(delai.getTime() + 1))).toEqual([0, delai]);
  await tenue(new Date(Date.now() + 60_000));
  expect(await vus()).toEqual([MARDI, MARDI, 1, 1, 1, 1]);
  const doublonsEtOuverture = async () => [(await doublonsPossibles(cave.id, "katrin@test.ch", MARDI, b))!.reservations.length, (await lireOuverture(cave.id, b)).reservations];
  expect(await doublonsEtOuverture()).toEqual([1, 1]);
  await tenue(new Date(Date.now() - 60_000));
  expect(await vus()).toEqual([null, null, 0, 0, 1, 0]);
  // La page de paiement est encore ouverte : le visiteur peut finir de payer, le doublon reste signalé jusqu'à sa fermeture.
  expect(await doublonsEtOuverture()).toEqual([1, 0]);
  await tenue(new Date(Date.now() - 60 * 60_000));
  expect(await doublonsEtOuverture()).toEqual([0, 0]);
});
