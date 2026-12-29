// @vitest-environment node
/** E2.4 — Prévenir les visiteurs d'une fermeture : une base neuve, une cave par test. */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import type { Email } from "@/connecteurs/brevo/client";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { configEnvoi, ERREUR_PREVENU, TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { creerBaseDeTest } from "./base-de-test";
import { ajouterFermeture, retirerFermeture } from "./calendrier";
import { avecCave, type Base } from "./client";
import { lireParJeton } from "./lien-personnel";
import { migrer } from "./migrer";
import { envoyerPourCave, preparerSoir } from "./notifications";
import { trouverCave, type Cave } from "./offres";
import { annulerReservation } from "./reservations";
import { caves, fermetures, fermeturesPrevenus, messagesVisiteur, offres, offreTextes, reservations, visiteurs } from "./schema";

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

/** Ce que l'action de la cave écrit pour un visiteur prévenu par e-mail. */
const preparer = (cave: Cave, fermetureId: string, reservationId: string, date = "2027-01-15") =>
  avecCave(cave.id, async (tx) => {
    const [m] = await tx.insert(messagesVisiteur).values({ caveId: cave.id, reservationId, type: "fermeture", langue: "fr", details: { date, heure: "19:00", mot: "" } }).returning({ id: messagesVisiteur.id });
    await tx.insert(fermeturesPrevenus).values({ caveId: cave.id, fermetureId, reservationId, date, moyen: "email", messageId: m.id });
  }, b);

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

describe("le rappel de la veille", () => {
  const VEILLE = new Date("2027-01-14T17:00:00Z");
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
    await avecCave(cave.id, (tx) => tx.insert(fermeturesPrevenus).values({ caveId: cave.id, fermetureId: f, reservationId: id, date: "2027-01-15", moyen: "telephone" }), b);
    expect(await preparerSoir(cave, VEILLE, b)).toMatchObject({ rappels: 0 });
  });

  it.each([
    ["pas parti", { etat: "echec", tentatives: TENTATIVES_MAX }, 1],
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
