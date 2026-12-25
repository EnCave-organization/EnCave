import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Cave } from "@/db/offres";
import { donneesSaisie } from "./saisie-donnees";

// V7 — Le jour proposé quand l'adresse n'en donne pas : le premier où une heure reste possible.
const offre = { id: "o", statut: "publiee", archiveeLe: null, modeDisponibilite: "reguliers", personnesMin: 1, personnesMax: 8, dureeMinutes: 60, delaiMinHeures: 0, modePrix: "gratuit", options: [], textes: [], lieu: "" };
const horaires = [2, 3].flatMap((jour) => ["10:00", "16:00"].map((heure) => ({ offreId: "o", jour, heure })));
vi.mock("@/db/calendrier", async (importer) => ({
  ...await importer<object>(),
  chargerCalendrier: () => ({ offres: [offre], dispo: { horaires, dates: [], fermetures: [], blocages: [], reservations: [], incompatibles: [], externes: [] } }),
}));
const cave = { id: "c", horizonJours: 60, offreDureeMinutesDefaut: 60, validation: "validee" } as Cave;
const mardi = "2027-01-05";
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => void vi.useRealTimers());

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
