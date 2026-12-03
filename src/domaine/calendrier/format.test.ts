import { describe, expect, it } from "vitest";
import { libellePlage, libelleEtatCreneau, libelleJour, libelleJourRelatif, libelleMois, libelleSemaine } from "./format";

describe("dates du calendrier à l'écran", () => {
  it("jours, mois, semaines", () => {
    expect(libelleJour("2026-12-08")).toBe("Mardi 8 décembre");
    expect(libellePlage("2026-12-24", "2027-01-04")).toBe("Du jeudi 24 décembre au lundi 4 janvier");
    expect(libellePlage("2026-12-24", "2026-12-24")).toBe("Jeudi 24 décembre");
    expect(libelleJourRelatif("2026-12-08", "2026-12-08")).toBe("Aujourd'hui");
    expect(libelleJourRelatif("2026-12-09", "2026-12-08")).toBe("Demain");
    expect(libelleMois("2026-12-15")).toBe("Décembre 2026");
    expect(libelleSemaine("2026-12-07")).toBe("Semaine du 7 au 13 décembre");
    expect(libelleSemaine("2026-12-28")).toBe("Semaine du 28 décembre au 3 janvier");
  });
  it("état d'un créneau", () => {
    expect(libelleEtatCreneau({ etat: "ouvert" })).toBeNull();
    expect(libelleEtatCreneau({ etat: "ferme", motif: "Vendanges" })).toBe("Fermé : Vendanges");
  });
});
