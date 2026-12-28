// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fermeturesDemo, jourDemo, vendrediDemo } from "./seed";
import { jourDeSemaine } from "@/domaine/calendrier/heure";

/** Retour du 18.12.2026 : la cave de démonstration vit au présent, pour chaque entretien. */
describe("Les dates de la démo suivent le jour du semis", () => {
  it("un jour où la cave reçoit (mardi à samedi), hors fermeture, dans le sens de l'écart", () => {
    // Jeudi 7 janvier 2027 : +2 donne samedi 9 ; +4 tombe lundi 11, donc mardi 12 ; -3 tombe lundi 4, fermé pour les fêtes, donc mercredi 23 décembre.
    expect(jourDemo("2027-01-07", 2)).toBe("2027-01-09");
    expect(jourDemo("2027-01-07", 4)).toBe("2027-01-12");
    expect(jourDemo("2027-01-07", -3)).toBe("2026-12-23");
    for (let e = -5; e <= 20; e++) expect([2, 3, 4, 5, 6]).toContain(jourDeSemaine(jourDemo("2027-01-07", e)));
  });
  it("semée pendant les fêtes, la cave est ouverte : la fermeture en cours n'est pas posée", () => {
    expect(fermeturesDemo("2026-12-29").map((f) => f.motif)).toEqual(["Vacances de carnaval"]);
    expect(fermeturesDemo("2026-12-23")).toHaveLength(2);
    for (const borne of ["2026-12-24", "2027-01-04"]) expect(fermeturesDemo(borne).map((f) => f.motif)).toEqual(["Vacances de carnaval"]);
    expect(jourDemo("2026-12-29", 2)).toBe("2026-12-31");
  });
  it("jamais pendant les fêtes à venir ; la soirée raclette tombe un vendredi à venir", () => {
    expect(jourDemo("2026-12-22", 3)).toBe("2027-01-05");
    const v = vendrediDemo("2027-01-07", 14);
    expect(jourDeSemaine(v)).toBe(5);
    expect(v >= "2027-01-21").toBe(true);
  });
});
