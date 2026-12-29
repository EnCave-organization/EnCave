// @vitest-environment node
/** E2.4 — Prévenir les visiteurs d'une fermeture : une base neuve, une cave par test. */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import type { Email } from "@/connecteurs/brevo/client";
import { etatPrevenu } from "@/domaine/calendrier/prevenir";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { configEnvoi, ERREUR_PREVENU, rendreMessageVisiteur, TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { creerBaseDeTest } from "./base-de-test";
import { ajouterFermeture, chargerCalendrier, retirerFermeture } from "./calendrier";
import { avecCave, type Base } from "./client";
import { lireParJeton } from "./lien-personnel";
import { migrer } from "./migrer";
import { envoyerPourCave, preparerSoir } from "./notifications";
import { trouverCave, type Cave } from "./offres";
import { annulerAppel, lirePrevenir, noterAppel, prevenirVisiteurs, reessayerPrevenir } from "./prevenir-fermeture";
import { reglerMessage } from "./jour";
import { annulerReservation, lireReservation } from "./reservations";
import { caves, fermetures, fermeturesPrevenus, messagesVisiteur, offres, offreTextes, paiements, reservations, visiteurs } from "./schema";

const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const CONGES = { du: "2027-01-11", au: "2027-01-17", motif: "Congés" };
const REEL = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.test" });

let b: Base;
const aFermer: (() => unknown)[] = [];
afterAll(async () => {
  for (const f of aFermer) await f();
});
beforeAll(async () => {
  const t = await creerBaseDeTest();
  b = t.b;
  aFermer.push(t.fermer);
});

let n = 0;
type Essai = { cave: Cave; reserver: (m?: Partial<typeof reservations.$inferInsert> & { nom?: string; email?: string | null; telephone?: string | null }) => Promise<string> };

async function nouvelleCave(m: Partial<typeof caves.$inferInsert> = {}): Promise<Essai> {
  const id = crypto.randomUUID();
  const offreId = crypto.randomUUID();
  const slug = `cave-${++n}`;
  await avecCave(id, async (tx) => {
    await tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: `Cave ${n}`, adresse: "Fully", email: `bonjour@${slug}.test`, telephone: "027 555 01 20", alertes: [], ...m });
    await tx.insert(offres).values({
      id: offreId, caveId: id, type: "degustation", modePrix: "par_personne", prixCentimes: 2500, personnesMin: 1, personnesMax: 12, languesParlees: ["fr"],
      languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 0, annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande",
    });
    await tx.insert(offreTextes).values({ caveId: id, offreId, langue: "fr", titre: "Dégustation découverte", etat: "relu" });
  }, b);
  const reserver: Essai["reserver"] = ({ nom = "Anna Müller", email = "anna@example.com", telephone = null, ...r } = {}) =>
    avecCave(id, async (tx) => {
      const [v] = await tx.insert(visiteurs).values({ caveId: id, nom, email, telephone, langue: r.langue ?? "fr" }).returning({ id: visiteurs.id });
      const [x] = await tx.insert(reservations).values({
        caveId: id, offreId, visiteurId: v.id, date: "2027-01-15", heure: "19:00", adultes: 8, langue: "fr", canal: "telephone", statut: "confirmee", annulationGratuiteHeures: 24, montantCentimes: 20000, creeeLe: MAINTENANT, ...r,
      }).returning({ id: reservations.id });
      return x.id;
    }, b);
  return { cave: (await trouverCave(slug, b))!, reserver };
}

const fermer = async (cave: Cave, f = CONGES) => (await ajouterFermeture(cave.id, f, b, MAINTENANT)).id;
const messagesDe = (cave: Cave, reservationId?: string) =>
  avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(reservationId ? eq(messagesVisiteur.reservationId, reservationId) : undefined).orderBy(messagesVisiteur.creeLe), b);
const deplacer = (cave: Cave, id: string, date: string) => avecCave(cave.id, (tx) => tx.update(reservations).set({ date }).where(eq(reservations.id, id)), b);
const poserEtat = (cave: Cave, reservationId: string, m: Partial<typeof messagesVisiteur.$inferInsert>) =>
  avecCave(cave.id, (tx) => tx.update(messagesVisiteur).set(m).where(and(eq(messagesVisiteur.reservationId, reservationId), eq(messagesVisiteur.type, "fermeture"))), b);

async function envoyer(cave: Cave, maintenant = MAINTENANT, refuser = false) {
  const partis: Email[] = [];
  await envoyerPourCave(cave, { maintenant, config: REEL, adresse: "https://encave.test", envoyer: async (e) => {
    if (refuser) throw new Error("Refus.");
    partis.push(e);
    return { id: null };
  } }, b);
  return partis;
}

const parEmail = (email: string | null) => !!email;
const prevenir = (cave: Cave, fermetureId: string, ids: string[], mot = "", maintenant = MAINTENANT) => prevenirVisiteurs(cave.id, fermetureId, ids, mot, parEmail, maintenant, b);
const preparer = (cave: Cave, fermetureId: string, id: string) => prevenir(cave, fermetureId, [id]);
/** L'état de chaque visiteur, comme l'écran Fermetures le montre. */
const etats = async (cave: Cave) =>
  Object.fromEntries((await chargerCalendrier(cave.id, b, { fermeesDes: MAINTENANT })).fermees.map((r) => [r.nom, etatPrevenu(r, r.note, parEmail(r.email))]));

describe("l'envoi : le message a encore un sens au moment de partir", () => {
  it("part une seule fois, avec la date et sans fichier d'agenda", async () => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    await preparer(cave, await fermer(cave), id);
    const partis = await envoyer(cave);
    expect(partis.map((e) => e.sujet)).toEqual(["Nous sommes fermés le jour de votre visite · vendredi 15 janvier 2027, 19:00"]);
    expect(partis[0]).toMatchObject({ repondreA: { email: cave.email }, pieces: [] });
    expect(partis[0].texte).toContain("Répondez à cet e-mail pour choisir une autre date.");
    expect(partis[0].html).not.toContain("/v/");
    expect(await envoyer(cave)).toEqual([]);
  });

  it.each([
    ["la réservation déplacée", (cave: Cave, id: string) => deplacer(cave, id, "2027-02-05")],
    ["la réservation déplacée dans la même fermeture", (cave: Cave, id: string) => deplacer(cave, id, "2027-01-12")],
    ["la réservation annulée", (cave: Cave, id: string) => annulerReservation(cave.id, id, "Doublon ou erreur de saisie", "", b, MAINTENANT)],
    ["la fermeture retirée", (cave: Cave, _: string, f: string) => retirerFermeture(cave.id, f, b)],
  ])("préparé, puis %s, puis la tâche du soir : rien ne part, même au premier essai", async (_, changer) => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    const f = await fermer(cave);
    await preparer(cave, f, id);
    await changer(cave, id, f);
    await preparerSoir(cave, MAINTENANT, b);
    expect(await envoyer(cave)).toEqual([]);
  });

  it("la visite a commencé : rien ne part", async () => {
    const { cave, reserver } = await nouvelleCave();
    await preparer(cave, await fermer(cave), await reserver());
    // 19:00 en Suisse, c'est 18:00 UTC.
    expect(await envoyer(cave, new Date("2027-01-15T18:00:01Z"))).toEqual([]);
    expect(await envoyer(cave, new Date("2027-01-15T17:59:00Z"))).toHaveLength(1);
  });
});

const VEILLE = new Date("2027-01-14T17:00:00Z");

describe("le rappel de la veille", () => {
  const rappels = async (cave: Cave) => (await messagesDe(cave)).filter((m) => m.type === "rappel").length;

  it("ne part pas à un visiteur prévenu ; part à celui que la cave accueille quand même", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const prevenu = await reserver();
    const groupe = await reserver({ nom: "Groupe attendu" });
    await preparer(cave, f, prevenu);
    await envoyer(cave);
    expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 1 });
    expect((await messagesDe(cave, groupe)).map((m) => m.type)).toEqual(["rappel"]);
  });

  it("prévenu par téléphone : pas de rappel", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const id = await reserver();
    await noterAppel(cave.id, f, id, MAINTENANT, b);
    expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 0 });
  });

  it.each([
    ["pas parti, plus aucun essai", { etat: "echec", tentatives: TENTATIVES_MAX }, 1],
    ["pas parti, mais retenté le même soir", { etat: "echec", tentatives: 1 }, 0],
    ["gardé en mode essai", { etat: "simule" }, 1],
    ["en route", { etat: "en_cours" }, 0],
    ["réglé par la cave", { etat: "bloque", erreur: ERREUR_PREVENU }, 0],
  ] as const)("message %s : %o", async (_, etat, attendus) => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    await preparer(cave, await fermer(cave), id);
    await poserEtat(cave, id, etat);
    await preparerSoir(cave, VEILLE, b);
    expect(await rappels(cave)).toBe(attendus);
  });

  it("prévenu pour une autre date, ou fermeture retirée : le rappel part", async () => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    const f = await fermer(cave);
    await preparer(cave, f, id);
    await deplacer(cave, id, "2027-01-16");
    expect(await preparerSoir(cave, new Date("2027-01-15T17:00:00Z"), b)).toMatchObject({ rappels: 1 });
    const autre = await reserver({ nom: "Marc" });
    await preparer(cave, f, autre);
    await retirerFermeture(cave.id, f, b);
    expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 1 });
  });

  it("un appel noté entre la préparation du rappel et son envoi : le rappel ne part pas", async () => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    const f = await fermer(cave);
    expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 1 });
    await noterAppel(cave.id, f, id, VEILLE, b);
    expect(await envoyer(cave, VEILLE)).toEqual([]);
  });

  it("un rappel en échec ne repart pas une fois le visiteur prévenu", async () => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    const f = await fermer(cave);
    await preparerSoir(cave, VEILLE, b);
    await envoyer(cave, VEILLE, true);
    await preparer(cave, f, id);
    expect((await envoyer(cave, VEILLE)).map((e) => e.sujet)).toEqual([expect.stringContaining("Nous sommes fermés")]);
  });
});

describe("prévenir : un seul message par visiteur, à ceux qui peuvent le recevoir", () => {
  it("trois cochés dont un sans e-mail : deux messages, dans la langue de chacun, avec le même mot", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const ids = [await reserver({ langue: "de" }), await reserver({ nom: "Marc" }), await reserver({ nom: "Famille Keller", email: null, telephone: "+41790000012" })];
    expect(await prevenir(cave, f, ids, "  Nous rouvrons le 18.\r\nÀ bientôt  ")).toEqual({ nouveaux: 2, deja: 0, inchanges: 0 });
    const mot = "Nous rouvrons le 18.\nÀ bientôt";
    expect((await messagesDe(cave)).map((m) => [m.type, m.langue, m.details])).toEqual(
      expect.arrayContaining([["fermeture", "de", { date: "2027-01-15", heure: "19:00", mot }], ["fermeture", "fr", { date: "2027-01-15", heure: "19:00", mot }]]),
    );
    expect(await messagesDe(cave)).toHaveLength(2);
    expect(await etats(cave)).toEqual({ "Anna Müller": "envoi", Marc: "envoi", "Famille Keller": "sans_email" });
    expect(await envoyer(cave)).toHaveLength(2);
    expect(await etats(cave)).toEqual({ "Anna Müller": "prevenu", Marc: "prevenu", "Famille Keller": "sans_email" });
    expect((await lireReservation(cave.id, ids[0], b))!.historique.at(-1)?.libelle).toBe("Prévenu de la fermeture par e-mail");
  });

  it("deux touchers en même temps : aucun doublon, le second sait que c'est déjà fait", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const ids = [await reserver(), await reserver({ nom: "Marc" })];
    const r = await Promise.all([prevenir(cave, f, ids), prevenir(cave, f, [...ids].reverse())]);
    expect(r.map((x) => x.nouveaux + x.deja)).toEqual([2, 2]);
    expect(r.reduce((s, x) => s + x.nouveaux, 0)).toBe(2);
    expect((await Promise.all([envoyer(cave), envoyer(cave)])).flat()).toHaveLength(2);
  });

  it("envoyé depuis un autre écran avec un autre mot, ou pas parti : on ne dit pas que ce message part", async () => {
    const { cave, reserver } = await nouvelleCave();
    const id = await reserver();
    const f = await fermer(cave);
    await prevenir(cave, f, [id]);
    expect(await prevenir(cave, f, [id], "Nous rouvrons le 18")).toEqual({ nouveaux: 0, deja: 0, inchanges: 1 });
    expect(await prevenir(cave, f, [id])).toEqual({ nouveaux: 0, deja: 1, inchanges: 0 });
    await poserEtat(cave, id, { etat: "echec", tentatives: 1 });
    expect(await prevenir(cave, f, [id])).toEqual({ nouveaux: 0, deja: 0, inchanges: 1 });
    expect(await messagesDe(cave, id)).toHaveLength(1);
  });

  it("une demande, un paiement en cours, une annulée, une visite hors de la fermeture ou un identifiant inventé : rien", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const annulee = await reserver({ nom: "Annulée" });
    await annulerReservation(cave.id, annulee, "Doublon ou erreur de saisie", "", b, MAINTENANT);
    const ids = [annulee, await reserver({ statut: "demandee" }), await reserver({ statut: "a_payer", tenueJusquAu: new Date(Date.now() + 600_000) }), await reserver({ date: "2027-01-18" }), crypto.randomUUID(), "pas-un-id"];
    expect(await prevenir(cave, f, ids)).toEqual({ nouveaux: 0, deja: 0, inchanges: 0 });
    expect(await prevenir(cave, crypto.randomUUID(), ids)).toEqual({ nouveaux: 0, deja: 0, inchanges: 0 });
    expect(await prevenir(cave, "pas-un-id", ids)).toEqual({ nouveaux: 0, deja: 0, inchanges: 0 });
    for (const id of ids) expect(await noterAppel(cave.id, f, id, MAINTENANT, b)).toBe(false);
    expect(await messagesDe(cave)).toEqual([]);
  });

  it("déplacée dans la même fermeture : de nouveau à prévenir, et le second message porte la nouvelle date", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const id = await reserver();
    await prevenir(cave, f, [id]);
    await envoyer(cave);
    await deplacer(cave, id, "2027-01-12");
    expect(await etats(cave)).toEqual({ "Anna Müller": "a_prevenir" });
    expect(await prevenir(cave, f, [id])).toEqual({ nouveaux: 1, deja: 0, inchanges: 0 });
    expect((await envoyer(cave)).map((e) => e.sujet)).toEqual([expect.stringContaining("mardi 12 janvier 2027")]);
  });

  it("jamais parti, déplacée puis remise à sa date : un seul message part", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const id = await reserver();
    await prevenir(cave, f, [id]);
    await deplacer(cave, id, "2027-01-12");
    await prevenir(cave, f, [id]);
    await deplacer(cave, id, "2027-01-15");
    await prevenir(cave, f, [id]);
    expect(await envoyer(cave)).toHaveLength(1);
  });
});

describe("au téléphone", () => {
  it("l'appel se note une fois et se rattrape ; « Annuler » n'efface jamais un e-mail parti", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const keller = await reserver({ nom: "Famille Keller", email: null });
    const anna = await reserver();
    expect(await noterAppel(cave.id, f, keller, MAINTENANT, b)).toBe(true);
    expect(await noterAppel(cave.id, f, keller, MAINTENANT, b)).toBe(true);
    await prevenir(cave, f, [anna]);
    await envoyer(cave);
    expect(await etats(cave)).toEqual({ "Anna Müller": "prevenu", "Famille Keller": "prevenu" });
    await annulerAppel(cave.id, f, keller, b);
    await annulerAppel(cave.id, f, anna, b);
    expect(await etats(cave)).toEqual({ "Anna Müller": "prevenu", "Famille Keller": "sans_email" });
    expect((await lireReservation(cave.id, keller, b))!.historique.slice(-2).map((h) => h.libelle)).toEqual(["Prévenu de la fermeture par téléphone", "Appel noté par erreur, retiré"]);
  });
});

it("« J'ai appelé » quand un e-mail existe déjà pour cette date : refusé s'il est parti ; s'il a échoué, l'appel le remplace et il ne repart pas", async () => {
  const { cave, reserver } = await nouvelleCave();
  const id = await reserver();
  const f = await fermer(cave);
  await preparer(cave, f, id);
  await poserEtat(cave, id, { etat: "envoye" });
  expect(await noterAppel(cave.id, f, id, MAINTENANT, b)).toBe(false);
  await poserEtat(cave, id, { etat: "echec", tentatives: 1 });
  expect(await noterAppel(cave.id, f, id, MAINTENANT, b)).toBe(true);
  expect(await envoyer(cave)).toEqual([]);
  expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 0 });
});

describe("réessayer un message pas parti", () => {
  it("touché deux fois, puis deux envois en même temps : un seul e-mail, avec le même mot", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const id = await reserver();
    await prevenir(cave, f, [id], "Nous rouvrons le 18.");
    for (let i = 0; i < TENTATIVES_MAX; i++) await envoyer(cave, MAINTENANT, true);
    expect(await etats(cave)).toEqual({ "Anna Müller": "pas_parti" });
    expect(await Promise.all([1, 2].map(() => reessayerPrevenir(cave.id, f, id, MAINTENANT, b)))).toEqual([true, true]);
    expect(await etats(cave)).toEqual({ "Anna Müller": "envoi" });
    const partis = (await Promise.all([envoyer(cave), envoyer(cave)])).flat();
    expect(partis).toHaveLength(1);
    expect(partis[0].texte).toContain("Nous rouvrons le 18.");
    // Un onglet resté ouvert : le message est parti, il ne repart pas.
    expect(await reessayerPrevenir(cave.id, f, id, MAINTENANT, b)).toBe(false);
    expect(await envoyer(cave)).toEqual([]);
  });

  it("réglé par la cave dans « À faire », ou visite déplacée : refusé", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const [regle, bouge] = [await reserver(), await reserver({ nom: "Marc" })];
    await prevenir(cave, f, [regle, bouge]);
    await envoyer(cave, MAINTENANT, true);
    await reglerMessage(cave.id, (await messagesDe(cave, regle))[0].id, b);
    await deplacer(cave, bouge, "2027-01-12");
    expect(await etats(cave)).toEqual({ "Anna Müller": "prevenu", Marc: "a_prevenir" });
    for (const id of [regle, bouge]) expect(await reessayerPrevenir(cave.id, f, id, MAINTENANT, b)).toBe(false);
    expect(await envoyer(cave)).toEqual([]);
  });
});

describe("ce que l'écran lit", () => {
  it("les réservations à prévenir ou à appeler, avec le montant payé et le message à relire, sans lien personnel", async () => {
    const { cave, reserver } = await nouvelleCave();
    const f = await fermer(cave);
    const anna = await reserver({ langue: "de" });
    await reserver({ nom: "Famille Keller", email: null, date: "2027-01-12" });
    await reserver({ nom: "Demande", statut: "demandee" });
    const marc = await reserver({ nom: "Marc" });
    await prevenir(cave, f, [marc]);
    await avecCave(cave.id, (tx) => tx.insert(paiements).values({ caveId: cave.id, reservationId: anna, sens: "encaissement", etat: "reussi", montantCentimes: 20000, moyen: "twint", fournisseur: "simulation" }), b);
    const lu = (await lirePrevenir(cave, f, parEmail, MAINTENANT, b))!;
    expect(lu.fermeture).toMatchObject(CONGES);
    expect(lu.visiteurs.map((v) => [v.nom, v.etat, v.paye])).toEqual([["Famille Keller", "sans_email", 0], ["Anna Müller", "a_prevenir", 20000]]);
    expect(Object.keys(lu.visiteurs[1].messages)).toEqual(["fr", "de"]);
    expect(rendreMessageVisiteur(lu.visiteurs[1].messages.de!).texte).toContain("Betrag: 200 CHF online bezahlt (TWINT)");
    expect(rendreMessageVisiteur(lu.visiteurs[1].messages.fr!).texte).toContain("Offre : Dégustation découverte");
    expect(lu.visiteurs[0].messages).toEqual({});
    expect(JSON.stringify(lu)).not.toMatch(/[0-9a-f]{64}/);
    expect(await lirePrevenir(cave, "pas-un-id", parEmail, MAINTENANT, b)).toBeNull();
  });

  it("une autre cave ne voit ni ne touche rien", async () => {
    const a = await nouvelleCave();
    const z = await nouvelleCave();
    const f = await fermer(a.cave);
    const chezZ = await fermer(z.cave);
    const [anna, keller] = [await a.reserver(), await a.reserver({ nom: "Famille Keller", email: null })];
    for (const ferm of [f, chezZ]) {
      expect(await prevenir(z.cave, ferm, [anna, keller])).toEqual({ nouveaux: 0, deja: 0, inchanges: 0 });
      expect(await noterAppel(z.cave.id, ferm, keller, MAINTENANT, b)).toBe(false);
    }
    expect(await lirePrevenir(z.cave, f, parEmail, MAINTENANT, b)).toBeNull();
    await prevenir(a.cave, f, [anna]);
    await envoyer(a.cave, MAINTENANT, true);
    await noterAppel(a.cave.id, f, keller, MAINTENANT, b);
    expect(await reessayerPrevenir(z.cave.id, f, anna, MAINTENANT, b)).toBe(false);
    await annulerAppel(z.cave.id, f, keller, b);
    expect(await etats(z.cave)).toEqual({});
    expect(await etats(a.cave)).toEqual({ "Anna Müller": "pas_parti", "Famille Keller": "prevenu" });
  });
});

it("l'ancien lien du visiteur dit que la cave est fermée, seulement s'il est prévenu", async () => {
  const { cave, reserver } = await nouvelleCave();
  const id = await reserver();
  const [{ jeton }] = await avecCave(cave.id, (tx) => tx.select({ jeton: reservations.jeton }).from(reservations).where(eq(reservations.id, id)), b);
  const f = await fermer(cave);
  const lire = async () => (await lireParJeton(cave, jeton, MAINTENANT, b))!.prevenuFerme;
  expect(await lire()).toBe(false);
  await preparer(cave, f, id);
  expect(await lire()).toBe(true);
  await deplacer(cave, id, "2027-02-05");
  expect(await lire()).toBe(false);
});

describe("la migration 0032 sur une base déjà remplie", () => {
  it("garde tout, ajoute le type et la table, cloisonnée", async () => {
    const dossier = mkdtempSync(join(tmpdir(), "encave-migrations-"));
    aFermer.push(() => rmSync(dossier, { recursive: true, force: true }));
    cpSync("src/db/migrations", dossier, { recursive: true });
    const fichier = join(dossier, "meta/_journal.json");
    const suivi = JSON.parse(readFileSync(fichier, "utf8"));
    writeFileSync(fichier, JSON.stringify({ ...suivi, entries: suivi.entries.filter((e: { idx: number }) => e.idx <= 31) }));
    const t = await creerBaseDeTest(dossier);
    aFermer.push(t.fermer);

    const ids = [crypto.randomUUID(), crypto.randomUUID()];
    const faites = await Promise.all(ids.map((caveId, i) => avecCave(caveId, async (tx) => {
      await tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id: caveId, slug: `avant-${i}`, nom: "Avant", adresse: "Fully" });
      const [o] = await tx.insert(offres).values({ caveId, type: "degustation", modePrix: "gratuit", personnesMin: 1, personnesMax: 12, languesParlees: ["fr"], languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 0, annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande" }).returning({ id: offres.id });
      const [v] = await tx.insert(visiteurs).values({ caveId, nom: "Anna", langue: "fr" }).returning({ id: visiteurs.id });
      const [r] = await tx.insert(reservations).values({ caveId, offreId: o.id, visiteurId: v.id, date: "2027-01-15", heure: "10:00", adultes: 2, langue: "fr", canal: "telephone", statut: "confirmee", annulationGratuiteHeures: 24 }).returning({ id: reservations.id });
      const [f] = await tx.insert(fermetures).values({ caveId, ...CONGES }).returning({ id: fermetures.id });
      await tx.insert(messagesVisiteur).values({ caveId, reservationId: r.id, type: "confirmation", langue: "fr", etat: "envoye" });
      return { caveId, reservationId: r.id, fermetureId: f.id };
    }, t.b)));

    await migrer(t.url);
    const [a, z] = faites;
    const note = { ...a, date: "2027-01-15", moyen: "telephone" as const };
    await avecCave(a.caveId, async (tx) => {
      expect(await tx.$count(messagesVisiteur)).toBe(1);
      await tx.insert(messagesVisiteur).values({ caveId: a.caveId, reservationId: a.reservationId, type: "fermeture", langue: "fr" });
      await tx.insert(fermeturesPrevenus).values(note);
    }, t.b);
    await expect(avecCave(a.caveId, (tx) => tx.insert(fermeturesPrevenus).values(note), t.b)).rejects.toMatchObject({ cause: { code: "23505" } });
    // L'autre cave ne lit rien et n'écrit pas chez sa voisine.
    expect(await avecCave(z.caveId, (tx) => tx.select().from(fermeturesPrevenus), t.b)).toEqual([]);
    await expect(avecCave(z.caveId, (tx) => tx.insert(fermeturesPrevenus).values({ ...note, ...z, caveId: a.caveId }), t.b)).rejects.toMatchObject({ cause: { code: "42501" } });
    expect((await t.b.execute(sql`select relforcerowsecurity as oui from pg_class where relname = 'fermetures_prevenus'`)).rows).toEqual([{ oui: true }]);
  });
});
