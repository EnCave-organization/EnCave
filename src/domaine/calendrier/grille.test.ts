import { describe, expect, it } from "vitest";
import { grilleDuMois, moisAccessibles, moisDe } from "./grille";

const aujourdhui = "2026-12-05"; // un samedi

describe("la grille d'un mois (calendrier de dates du back-office)", () => {
  it("commence au lundi, finit au dimanche, et compte des semaines entières", () => {
    const g = grilleDuMois("2026-12", { aujourdhui });
    expect(g.length % 7).toBe(0);
    expect(g[0].date).toBe("2026-11-30"); // le 1er décembre 2026 est un mardi
    expect(g.at(-1)!.date).toBe("2027-01-03");
    expect(g.filter((j) => j.dansMois)).toHaveLength(31);
  });

  it("un mois qui commence un lundi n'a pas de jour avant", () => {
    const g = grilleDuMois("2026-06", { aujourdhui });
    expect(g[0]).toMatchObject({ date: "2026-06-01", dansMois: true });
  });

  it("marque aujourd'hui, les week-ends et les jours des autres mois", () => {
    const g = grilleDuMois("2026-12", { aujourdhui });
    expect(g.find((j) => j.date === "2026-12-05")).toMatchObject({ aujourdhui: true, weekend: true });
    expect(g.find((j) => j.date === "2026-12-07")).toMatchObject({ aujourdhui: false, weekend: false });
    expect(g.find((j) => j.date === "2026-11-30")!.dansMois).toBe(false);
  });

  it("désactive ce qui est avant le minimum ou après le maximum", () => {
    const g = grilleDuMois("2026-12", { aujourdhui, min: "2026-12-05", max: "2026-12-20" });
    const etat = (d: string) => g.find((j) => j.date === d)!.actif;
    expect(etat("2026-12-04")).toBe(false);
    expect(etat("2026-12-05")).toBe(true);
    expect(etat("2026-12-20")).toBe(true);
    expect(etat("2026-12-21")).toBe(false);
  });

  it("avec une liste de jours ouverts, seuls ces jours sont actifs et portent le point", () => {
    const g = grilleDuMois("2026-12", { aujourdhui, min: "2026-12-05", ouverts: ["2026-12-08", "2026-12-12"] });
    expect(g.filter((j) => j.actif).map((j) => j.date)).toEqual(["2026-12-08", "2026-12-12"]);
    expect(g.filter((j) => j.point).map((j) => j.date)).toEqual(["2026-12-08", "2026-12-12"]);
  });

  it("heure libre : les jours sans créneau restent actifs, seuls les jours ouverts portent le point", () => {
    const g = grilleDuMois("2026-12", { aujourdhui, min: "2026-12-05", max: "2026-12-20", ouverts: ["2026-12-08"], sansCreneau: true });
    expect(g.filter((j) => j.actif)).toHaveLength(16);
    expect(g.filter((j) => j.point).map((j) => j.date)).toEqual(["2026-12-08"]);
  });

  it("sans liste de jours ouverts, aucun point (le calendrier ne sait rien de la disponibilité)", () => {
    const g = grilleDuMois("2026-12", { aujourdhui, min: "2026-12-05" });
    expect(g.some((j) => j.point)).toBe(false);
  });

  it("marque le jour choisi", () => {
    const g = grilleDuMois("2026-12", { aujourdhui, choisi: "2026-12-12" });
    expect(g.filter((j) => j.choisi).map((j) => j.date)).toEqual(["2026-12-12"]);
  });
});

describe("naviguer de mois en mois", () => {
  it("donne le mois d'une date, et s'arrête aux bornes", () => {
    expect(moisDe("2026-12-31")).toBe("2026-12");
    expect(moisAccessibles("2026-12", { min: "2026-12-05", max: "2027-03-10" })).toEqual({ precedent: null, suivant: "2027-01" });
    expect(moisAccessibles("2027-03", { min: "2026-12-05", max: "2027-03-10" })).toEqual({ precedent: "2027-02", suivant: null });
  });

  it("sans bornes, on peut aller des deux côtés, d'une année à l'autre", () => {
    expect(moisAccessibles("2026-01", {})).toEqual({ precedent: "2025-12", suivant: "2026-02" });
  });
});
