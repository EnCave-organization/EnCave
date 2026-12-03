import { describe, expect, it } from "vitest";
import { ajouterJours, dateLocale, heureLocale, instantDepuis, jourDeSemaine, lundiDe } from "./heure";

describe("heure suisse (Europe/Zurich)", () => {
  it("hiver : 10:00 le 23.3.2027 = 09:00 UTC", () => {
    expect(instantDepuis("2027-03-23", "10:00")?.toISOString()).toBe("2027-03-23T09:00:00.000Z");
  });
  it("été : 10:00 le 29.3 et le 31.3.2027 = 08:00 UTC", () => {
    expect(instantDepuis("2027-03-29", "10:00")?.toISOString()).toBe("2027-03-29T08:00:00.000Z");
    expect(instantDepuis("2027-03-31", "10:00")?.toISOString()).toBe("2027-03-31T08:00:00.000Z");
  });
  it("02:30 le 28.3.2027 n'existe pas", () => {
    expect(instantDepuis("2027-03-28", "02:30")).toBeNull();
  });
  it("02:30 le 31.10.2027 existe deux fois : la première compte", () => {
    expect(instantDepuis("2027-10-31", "02:30")?.toISOString()).toBe("2027-10-31T00:30:00.000Z");
  });
  it("dimanche 10:00 le 31.10.2027 = 09:00 UTC", () => {
    expect(instantDepuis("2027-10-31", "10:00")?.toISOString()).toBe("2027-10-31T09:00:00.000Z");
  });
  it("date et heure locales d'un instant", () => {
    const i = new Date("2026-12-31T23:30:00Z");
    expect(dateLocale(i)).toBe("2027-01-01");
    expect(heureLocale(i)).toBe("00:30");
  });
  it("jours : semaine ISO, ajout, lundi", () => {
    expect(jourDeSemaine("2026-12-07")).toBe(1);
    expect(jourDeSemaine("2026-12-13")).toBe(7);
    expect(ajouterJours("2026-12-31", 1)).toBe("2027-01-01");
    expect(ajouterJours("2027-03-28", 1)).toBe("2027-03-29");
    expect(lundiDe("2026-12-13")).toBe("2026-12-07");
    expect(lundiDe("2026-12-07")).toBe("2026-12-07");
  });
});
