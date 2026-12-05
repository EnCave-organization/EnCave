import { describe, expect, it } from "vitest";
import { fuseauConnu, instantDepuisMural, muralDepuis } from "./heure";

const m = (annee: number, mois: number, jour: number, heure: number, minute = 0) => ({ annee, mois, jour, heure, minute, seconde: 0 });

describe("autres fuseaux", () => {
  it("reconnaît les fuseaux IANA et refuse les noms Windows", () => {
    expect(fuseauConnu("Europe/Zurich")).toBe(true);
    expect(fuseauConnu("UTC")).toBe(true);
    expect(fuseauConnu("W. Europe Standard Time")).toBe(false);
    expect(fuseauConnu("")).toBe(false);
  });
  it("convertit une heure au mur en instant, hiver et été", () => {
    expect(instantDepuisMural(m(2026, 12, 8, 10), "Europe/Zurich").toISOString()).toBe("2026-12-08T09:00:00.000Z");
    expect(instantDepuisMural(m(2027, 7, 1, 10), "Europe/Zurich").toISOString()).toBe("2027-07-01T08:00:00.000Z");
    expect(instantDepuisMural(m(2026, 12, 8, 10), "America/New_York").toISOString()).toBe("2026-12-08T15:00:00.000Z");
  });
  it("heure inexistante du printemps : l'heure avance", () => {
    expect(instantDepuisMural(m(2027, 3, 28, 2, 30), "Europe/Zurich").toISOString()).toBe("2027-03-28T01:30:00.000Z");
  });
  it("heure double de l'automne : la première", () => {
    expect(instantDepuisMural(m(2027, 10, 31, 2, 30), "Europe/Zurich").toISOString()).toBe("2027-10-31T00:30:00.000Z");
  });
  it("lit l'heure au mur d'un instant", () => {
    expect(muralDepuis(new Date("2027-07-01T08:00:00Z"), "Europe/Zurich")).toEqual(m(2027, 7, 1, 10));
  });
});
