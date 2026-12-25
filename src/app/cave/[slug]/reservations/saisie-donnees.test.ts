import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Cave } from "@/db/offres";
import { donneesSaisie } from "./saisie-donnees";

// V7 — Le jour proposé quand l'adresse n'en donne pas : le premier où une heure reste possible.
const offre = { id: "o", statut: "publiee", archiveeLe: null, modeDisponibilite: "reguliers", personnesMin: 1, personnesMax: 8, dureeMinutes: 60, delaiMinHeures: 0, modePrix: "gratuit", options: [], textes: [], lieu: "" };
const tardive = { ...offre, id: "samedi" };
let offres = [offre];
let reservations: object[] = [];
const horaires = [2, 3].flatMap((jour) => ["10:00", "16:00"].map((heure) => ({ offreId: "o", jour, heure }))).concat({ offreId: "samedi", jour: 6, heure: "10:00" });
vi.mock("@/db/calendrier", async (importer) => ({
  ...await importer<object>(),
  chargerCalendrier: () => ({ offres, dispo: { horaires, dates: [], fermetures: [], blocages: [], reservations, incompatibles: [], externes: [] } }),
}));
const cave = { id: "c", horizonJours: 60, offreDureeMinutesDefaut: 60, validation: "validee" } as Cave;
const mardi = "2027-01-05";
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => (vi.useRealTimers(), void (offres = [offre]), void (reservations = [])));

it.each([["15:00", mardi], ["20:00", "2027-01-06"]])("à %s, sans jour dans l'adresse : %s", async (heure, attendu) => {
  vi.setSystemTime(new Date(`${mardi}T${heure}:00+01:00`));
  const d = await donneesSaisie(cave, {});
  expect(d.date).toBe(attendu);
  expect(d.creneaux.some((c) => c.etat === "ouvert")).toBe(true);
});

it("un jour choisi dans l'adresse est respecté", async () => {
  vi.setSystemTime(new Date(`${mardi}T15:00:00+01:00`));
  expect((await donneesSaisie(cave, { date: "2027-01-12" })).date).toBe("2027-01-12");
});

it("sans offre ni jour demandés, l'offre ouverte le plus tôt, pas la première de la liste", async () => {
  offres = [tardive, offre];
  vi.setSystemTime(new Date(`${mardi}T14:00:00+01:00`));
  expect(await donneesSaisie(cave, {})).toMatchObject({ offreId: "o", date: mardi });
  expect(await donneesSaisie(cave, { offreId: "samedi" })).toMatchObject({ offreId: "samedi", date: "2027-01-09" });
  expect((await donneesSaisie(cave, { date: "2027-01-09" })).offreId).toBe("samedi");
});

it("un jour complet ne passe pas devant une visite qui a de la place", async () => {
  offres = [offre, tardive];
  reservations = ["2027-01-05", "2027-01-06"].map((date, i) => ({ id: `r${i}`, offreId: "o", date, heure: "16:00", personnes: 8, dureeMinutes: 60 }));
  vi.setSystemTime(new Date(`${mardi}T14:00:00+01:00`));
  expect(await donneesSaisie(cave, {})).toMatchObject({ offreId: "o", date: "2027-01-06" });
});

it("le délai minimum des visiteurs n'écarte pas la visite de dans une heure", async () => {
  offres = [{ ...offre, delaiMinHeures: 48 }];
  vi.setSystemTime(new Date(`${mardi}T15:00:00+01:00`));
  expect((await donneesSaisie(cave, {})).date).toBe(mardi);
});
