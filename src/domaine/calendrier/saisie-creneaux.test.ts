import { describe, expect, it } from "vitest";
import { MESSAGES_CALENDRIER } from "./regles";
import { aDesCreneaux, creneauxParSemaine, lireCreneauxSaisis, MESSAGE_SANS_CRENEAU } from "./saisie-creneaux";

const maintenant = new Date("2026-12-04T12:00:00Z");
const ID = "6f1d0c1e-1111-4a4a-8a8a-1234567890ab";

describe("créneaux saisis avec une nouvelle offre (refonte, étape 4)", () => {
  it("lit des créneaux réguliers « jour|heure », sans doublon", () => {
    const r = lireCreneauxSaisis({ mode: "reguliers", horaires: ["6|10:00", "7|10:00", "6|10:00"], dates: [], incompatibles: [] }, maintenant);
    expect(r).toEqual({ ok: true, creneaux: { mode: "reguliers", horaires: [{ jour: 6, heure: "10:00" }, { jour: 7, heure: "10:00" }], dates: [], incompatibles: [] } });
  });

  it("ne garde que ce qui sert au mode choisi", () => {
    const r = lireCreneauxSaisis({ mode: "dates", horaires: ["6|10:00"], dates: ["2027-01-09|18:30"], incompatibles: [] }, maintenant);
    expect(r.ok && r.creneaux.horaires).toEqual([]);
    expect(r.ok && r.creneaux.dates).toEqual([{ date: "2027-01-09", heure: "18:30" }]);
  });

  it("refuse une heure mal écrite, un jour hors semaine, une date passée", () => {
    expect(lireCreneauxSaisis({ mode: "reguliers", horaires: ["6|25:00"], dates: [], incompatibles: [] }, maintenant)).toEqual({ ok: false, erreur: MESSAGES_CALENDRIER.heure });
    expect(lireCreneauxSaisis({ mode: "reguliers", horaires: ["8|10:00"], dates: [], incompatibles: [] }, maintenant)).toEqual({ ok: false, erreur: MESSAGES_CALENDRIER.jour });
    expect(lireCreneauxSaisis({ mode: "dates", horaires: [], dates: ["2026-12-01|10:00"], incompatibles: [] }, maintenant)).toEqual({ ok: false, erreur: MESSAGES_CALENDRIER.datePassee });
  });

  it("refuse un mode inconnu et une offre incompatible mal formée", () => {
    expect(lireCreneauxSaisis({ mode: "toujours", horaires: [], dates: [], incompatibles: [] }, maintenant)).toEqual({ ok: false, erreur: MESSAGES_CALENDRIER.mode });
    expect(lireCreneauxSaisis({ mode: "sur_demande", horaires: [], dates: [], incompatibles: ["pas-un-id"] }, maintenant).ok).toBe(false);
    expect(lireCreneauxSaisis({ mode: "sur_demande", horaires: [], dates: [], incompatibles: [ID, ID] }, maintenant)).toMatchObject({ ok: true, creneaux: { incompatibles: [ID] } });
  });

  it("dit si l'offre a de quoi se réserver", () => {
    expect(aDesCreneaux({ mode: "sur_demande", horaires: [], dates: [], incompatibles: [] })).toBe(true);
    expect(aDesCreneaux({ mode: "reguliers", horaires: [], dates: [], incompatibles: [] })).toBe(false);
    expect(aDesCreneaux({ mode: "dates", horaires: [], dates: [{ date: "2027-01-09", heure: "18:30" }], incompatibles: [] })).toBe(true);
    expect(MESSAGE_SANS_CRENEAU).toMatch(/Sur demande/);
  });

  it("compte les créneaux par semaine", () => {
    expect(creneauxParSemaine([{ jour: 1, heure: "10:00" }, { jour: 2, heure: "10:00" }, { jour: 2, heure: "15:00" }])).toBe(3);
  });
});
