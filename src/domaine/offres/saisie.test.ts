// @vitest-environment node
import { describe, expect, it } from "vitest";
import { erreursParChamp, schemaSaisieOffre } from "./saisie";
import { DUREE_OFFRE, PRIX_MAX_CENTIMES } from "./choix";

const base = {
  type: "degustation",
  titre: "Dégustation",
  modePrix: "par_personne",
  prix: "25",
  personnesMin: "2",
  personnesMax: "12",
  languesParlees: ["fr"],
  confirmation: "immediate",
  delaiMinHeures: "2",
  annulationGratuiteHeures: "24",
};

const duree = (v: string) => schemaSaisieOffre.safeParse({ ...base, duree: v });

describe("3.2 : la durée d'une offre se saisit en minutes, pas dans une liste", () => {
  it("75 minutes est accepté (impossible avec l'ancienne liste fixe)", () => {
    const r = duree("75");
    expect(r.success && r.data.duree).toBe(75);
  });

  it("vide : durée variable", () => {
    const r = duree("");
    expect(r.success && r.data.duree).toBeNull();
  });

  it("les bornes viennent de choix.ts : en dessous du minimum, au-dessus du maximum ou pas entier, c'est refusé avec un message clair", () => {
    for (const v of [String(DUREE_OFFRE.min - 1), String(DUREE_OFFRE.max + 1), "0", "-30", "abc", "60.5"]) {
      const r = duree(v);
      expect(r.success, v).toBe(false);
      if (!r.success) expect(r.error.issues[0].message).toContain("minutes");
    }
    expect(duree(String(DUREE_OFFRE.min)).success).toBe(true);
    expect(duree(String(DUREE_OFFRE.max)).success).toBe(true);
  });
});

describe("un prix démesuré est refusé sous son champ, avant la base (vigneron novice, 31.12.2026)", () => {
  const plafond = String(PRIX_MAX_CENTIMES / 100);
  const trop = `${plafond}.05`;
  it.each([
    ["prix", { prix: trop }],
    ["prixEnfant", { prixEnfant: "99999999999" }],
    ["options.0.prix", { options: [{ nom: "Planchette", prix: trop }] }],
  ])("%s", (champ, m) => {
    const r = schemaSaisieOffre.safeParse({ ...base, ...m });
    expect(r.success).toBe(false);
    if (!r.success) expect(erreursParChamp(r.error)).toEqual({ [champ]: `Ce prix est trop grand : ${plafond} CHF au plus.` });
  });
  it("le plafond lui-même passe", () => {
    expect(schemaSaisieOffre.safeParse({ ...base, prix: plafond }).success).toBe(true);
  });
});
