// @vitest-environment node
import { afterAll, beforeAll, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { offresCsv, reservationsCsv, visiteursCsv } from "@/domaine/export/regles";
import { jetonFlux } from "./agendas";
import { creerBaseDeTest } from "./base-de-test";
import { avecCave, definirAuteur, type Base } from "./client";
import { effacerVisiteur } from "./donnees-cave";
import { lireExportOffres, lireExportReservations, lireExportVisiteurs } from "./export-donnees";
import { listerVisiteurs } from "./reservations";
import { accordsNouvelles, caves, journal, offreDates, offreHoraires, offreOptions, offrePhotos, offres, offreTextes, reservations, visiteurs } from "./schema";

let b: Base;
let fermer: () => Promise<void>;

type Resa = typeof reservations.$inferInsert;

/** Une cave et son offre ; `reserver` et `noterVisiteur` y ajoutent ce dont chaque test a besoin. */
async function nouvelleCave(slug: string) {
  const id = crypto.randomUUID();
  const offreId = crypto.randomUUID();
  await avecCave(id, async (tx) => {
    await tx.insert(caves).values({
      id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation", offreModePrixDefaut: "par_personne",
      offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1, offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate",
      offreDelaiMinHeuresDefaut: 0, offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
    });
    await tx.insert(offres).values({
      id: offreId, caveId: id, type: "degustation", modePrix: "par_personne", prixCentimes: 2500, personnesMin: 1, personnesMax: 12, languesParlees: ["fr"],
      languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 0, annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande",
    });
    await tx.insert(offreTextes).values({ offreId, caveId: id, langue: "fr", titre: `Dégustation ${slug}`, etat: "relu" });
    await tx.insert(offreTextes).values({ offreId, caveId: id, langue: "de", titre: "Weinprobe", etat: "relu" });
  }, b);
  const noterVisiteur = async (nom: string, v: Partial<typeof visiteurs.$inferInsert> = {}) =>
    (await avecCave(id, (tx) => tx.insert(visiteurs).values({ caveId: id, nom, langue: "fr", ...v }).returning({ id: visiteurs.id }), b))[0].id;
  const reserver = (visiteurId: string, ...lignes: Partial<Resa>[]) =>
    avecCave(id, (tx) => tx.insert(reservations).values(lignes.map((l) => ({
      caveId: id, offreId, visiteurId, date: "2026-12-08", heure: "10:00", adultes: 2, langue: "fr" as const, canal: "telephone" as const,
      statut: "confirmee" as const, annulationGratuiteHeures: 24, ...l,
    }))).returning(), b);
  return { id, slug, offreId, noterVisiteur, reserver };
}

const fichiers = async (caveId: string) => offresCsv(await lireExportOffres(caveId, b)) + reservationsCsv(await lireExportReservations(caveId, b)) + visiteursCsv(await lireExportVisiteurs(caveId, b));

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(async () => {
  await fermer?.();
});

it("rien d'une autre cave ne sort dans les fichiers", async () => {
  const [a, autre] = [await nouvelleCave("cloison-a"), await nouvelleCave("cloison-b")];
  await a.reserver(await a.noterVisiteur("Anna"), { remarques: "table ronde" });
  const zoe = await autre.noterVisiteur("Zoé Autrecave", { email: "zoe@example.com" });
  await autre.reserver(zoe, { remarques: "secret de la cave B" });
  const tout = await fichiers(a.id);
  expect(tout).toContain("Dégustation cloison-a");
  expect(tout).toContain("table ronde");
  for (const trace of ["Zoé", "zoe@example.com", "cloison-b", "secret de la cave B"]) expect(tout).not.toContain(trace);
});

it("tout sort, dans l'ordre des visites : annulées, venues, remarques et notes comprises", async () => {
  const c = await nouvelleCave("ordre");
  await c.reserver(await c.noterVisiteur("Anna"),
    { date: "2026-12-09", heure: "09:00", statut: "annulee_cave", motifAnnulation: "Météo" },
    { date: "2026-12-08", heure: "14:00", statut: "venue", remarques: "allergie aux noix", noteApres: "6 cornalins" },
    { date: "2026-12-08", heure: "10:00", numero: 9002 },
    { date: "2026-12-08", heure: "10:00", numero: 9001 },
  );
  const l = await lireExportReservations(c.id, b);
  expect(l.map((r) => [r.date, r.heure])).toEqual([["2026-12-08", "10:00"], ["2026-12-08", "10:00"], ["2026-12-08", "14:00"], ["2026-12-09", "09:00"]]);
  expect(l.slice(0, 2).map((r) => r.numero)).toEqual([9001, 9002]);
  expect(l[2]).toMatchObject({ statut: "venue", remarques: "allergie aux noix", noteApres: "6 cornalins", offre: "Dégustation ordre" });
  expect(l[3]).toMatchObject({ statut: "annulee_cave", motifAnnulation: "Météo" });
});

it("chaque offre sort avec ses créneaux, dates, options, traductions et photos ; brouillons et archivées comprises", async () => {
  const c = await nouvelleCave("offres");
  const autreId = crypto.randomUUID();
  await avecCave(c.id, async (tx) => {
    const de = { caveId: c.id, offreId: c.offreId };
    await tx.insert(offreHoraires).values([{ ...de, jour: 6, heure: "14:00" }, { ...de, jour: 6, heure: "10:00" }]);
    await tx.insert(offreDates).values({ ...de, date: "2025-12-05", heure: "19:30" });
    await tx.insert(offreOptions).values([{ ...de, nom: "Verre", prixCentimes: 900, position: 1 }, { ...de, nom: "Planchette", prixCentimes: 1500, position: 0 }]);
    await tx.insert(offrePhotos).values({ ...de, url: "https://photos.example/a.jpg", position: 0 });
    await tx.insert(offres).values({
      id: autreId, caveId: c.id, type: "groupe", modePrix: "sur_devis", personnesMin: 10, personnesMax: 40, languesParlees: ["fr"], languesPubliees: [],
      confirmation: "par_la_cave", delaiMinHeures: 48, annulationGratuiteHeures: 168, modeDisponibilite: "sur_demande", archiveeLe: new Date("2026-12-10T12:00:00Z"),
    });
  }, b);
  const l = await lireExportOffres(c.id, b);
  expect(l).toHaveLength(2);
  expect(l[0]).toMatchObject({ statut: "brouillon", photos: ["https://photos.example/a.jpg"], options: [{ nom: "Planchette" }, { nom: "Verre" }] });
  const csv = offresCsv(l);
  for (const x of ["Samedi 10:00, 14:00", "05.12.2025 19:30", "Weinprobe", "Planchette (15.00 CHF), Verre (9.00 CHF)", "Sans titre", "Archivée le 10.12.2026"]) expect(csv).toContain(x);
  // Rien d'une offre ne passe sur l'autre.
  expect(l[1]).toMatchObject({ horaires: [], dates: [], options: [], photos: [], textes: [] });
});

it("250 réservations et 250 visiteurs sortent tous", async () => {
  const c = await nouvelleCave("volume");
  await c.reserver(await c.noterVisiteur("Anna"), ...Array.from({ length: 250 }, () => ({})));
  await avecCave(c.id, (tx) => tx.insert(visiteurs).values(Array.from({ length: 249 }, (_, i) => ({ caveId: c.id, nom: `V${i}`, langue: "fr" as const }))), b);
  expect(await lireExportReservations(c.id, b)).toHaveLength(250);
  expect(await lireExportVisiteurs(c.id, b)).toHaveLength(250);
});

it("un visiteur effacé disparaît, sa réservation reste sans donnée personnelle ; un vrai « Visiteur effacé » reste", async () => {
  const c = await nouvelleCave("efface");
  const anna = await c.noterVisiteur("Anna Müller", { email: "anna@example.com", telephone: "+41790000001" });
  const [r] = await c.reserver(anna, { remarques: "Anna est allergique", noteApres: "Anna a aimé", statut: "annulee_visiteur", motifAnnulation: "Anna malade", montantCentimes: 5000 });
  await c.noterVisiteur("Visiteur effacé", { email: "homonyme@example.com" });
  await effacerVisiteur("efface", "anna@example.com", { b, confirmer: true });
  expect((await lireExportVisiteurs(c.id, b)).map((v) => v.email)).toEqual(["homonyme@example.com"]);
  expect(await lireExportReservations(c.id, b)).toEqual([
    expect.objectContaining({ numero: r.numero, montantCentimes: 5000, nom: "Visiteur effacé", email: null, telephone: null, remarques: "", noteApres: "", motifAnnulation: "effacé" }),
  ]);
  const tout = await fichiers(c.id);
  for (const trace of ["Anna", "anna@", "790000001", "79 000 00 01"]) expect(tout).not.toContain(trace);
});

it("le dernier accord sort avec son texte ; sans accord, rien", async () => {
  const c = await nouvelleCave("accords");
  const anna = await c.noterVisiteur("Anna");
  await c.noterVisiteur("Bruno");
  await avecCave(c.id, (tx) => tx.insert(accordsNouvelles).values([
    { caveId: c.id, visiteurId: anna, canal: "site", texte: "Nouveau texte", langue: "fr", donneLe: new Date("2026-12-05T10:00:00Z") },
    { caveId: c.id, visiteurId: anna, canal: "telephone", texte: "Ancien texte", langue: "fr", donneLe: new Date("2026-11-05T10:00:00Z") },
  ]), b);
  const l = await lireExportVisiteurs(c.id, b);
  expect(l.map((v) => [v.nom, v.accord])).toEqual([
    ["Anna", { le: new Date("2026-12-05T10:00:00Z"), canal: "site", texte: "Nouveau texte" }],
    ["Bruno", null],
  ]);
});

it("aucun jeton ne sort, même collé dans une remarque", async () => {
  const c = await nouvelleCave("jetons");
  const [r] = await c.reserver(await c.noterVisiteur("Anna"), {});
  await avecCave(c.id, (tx) => tx.update(reservations).set({ remarques: `Voir https://encave.test/v/${r.jeton}` }).where(eq(reservations.id, r.id)), b);
  const flux = await jetonFlux(c.id, b);
  const tout = await fichiers(c.id);
  expect(tout).toContain("Voir https://encave.test/v/[jeton retiré]");
  for (const secret of [r.jeton, flux, r.id, r.visiteurId, c.id]) expect(tout).not.toContain(secret);
});

it("le compte et la dernière visite sont ceux de l'écran Visiteurs", async () => {
  const c = await nouvelleCave("comptes");
  await c.reserver(await c.noterVisiteur("Anna"), { date: "2026-12-08" }, { date: "2026-12-20", statut: "annulee_visiteur" });
  await c.reserver(await c.noterVisiteur("Bruno"), { statut: "annulee_cave" });
  await c.noterVisiteur("Chloé");
  const colonnes = (l: { nom: string; nbReservations: number; derniere: string | null }[]) => l.map((v) => [v.nom, v.nbReservations, v.derniere]);
  const exportes = colonnes(await lireExportVisiteurs(c.id, b));
  expect(exportes).toEqual([["Anna", 2, "2026-12-08"], ["Bruno", 1, null], ["Chloé", 0, null]]);
  expect(exportes).toEqual(colonnes(await listerVisiteurs(c.id, "", b)));
});

it("chaque téléchargement laisse une ligne au journal : qui, quel fichier, combien, aucun visiteur", async () => {
  const c = await nouvelleCave("journal");
  await c.reserver(await c.noterVisiteur("Anna Müller", { email: "anna@example.com" }), {}, {});
  definirAuteur(async () => "Claire <claire@a.example>");
  try {
    await lireExportOffres(c.id, b);
    await lireExportReservations(c.id, b);
    await lireExportVisiteurs(c.id, b);
  } finally {
    definirAuteur(async () => null);
  }
  const traces = await avecCave(c.id, (tx) => tx.select().from(journal).where(and(eq(journal.objet, "cave"), eq(journal.action, "donnees_telechargees"))), b);
  expect(traces.map((t) => [t.auteur, t.objetId, t.details])).toEqual(expect.arrayContaining([
    ["Claire <claire@a.example>", c.id, { fichier: "offres", lignes: 1, par: "cave" }],
    ["Claire <claire@a.example>", c.id, { fichier: "reservations", lignes: 2, par: "cave" }],
    ["Claire <claire@a.example>", c.id, { fichier: "visiteurs", lignes: 1, par: "cave" }],
  ]));
  expect(traces).toHaveLength(3);
  expect(JSON.stringify(traces)).not.toMatch(/Anna|anna@/);
});
