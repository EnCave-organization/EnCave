import { describe, expect, it } from "vitest";
import {
  FORMULES,
  PLACES_FONDATRICES_TOTAL,
  REDUCTION_FONDATEUR,
  placesFondatricesRestantes,
  prixFondateur,
} from "./offre-commerciale";

describe("offre commerciale (D-092, D-093)", () => {
  it("fixe les prix des trois formules à 90, 190 et 390 CHF par mois", () => {
    expect(FORMULES.map((f) => [f.id, f.prix])).toEqual([
      ["essentiel", 90],
      ["cave", 190],
      ["domaine", 390],
    ]);
  });

  it("calcule le prix fondateur depuis la réduction : 45, 95 et 195 CHF", () => {
    expect(REDUCTION_FONDATEUR).toBe(0.5);
    for (const f of FORMULES) {
      expect(prixFondateur(f.prix)).toBe(Math.round(f.prix * (1 - REDUCTION_FONDATEUR)));
    }
    expect(FORMULES.map((f) => prixFondateur(f.prix))).toEqual([45, 95, 195]);
  });

  it("garde Domaine « bientôt » et ouvre les deux autres formules", () => {
    expect(FORMULES.map((f) => [f.id, f.statut])).toEqual([
      ["essentiel", "ouverte"],
      ["cave", "ouverte"],
      ["domaine", "bientot"],
    ]);
  });

  it("garde les places fondatrices restantes entre 0 et le total", () => {
    expect(PLACES_FONDATRICES_TOTAL).toBeGreaterThan(0);
    const restantes = placesFondatricesRestantes();
    expect(restantes).toBeGreaterThanOrEqual(0);
    expect(restantes).toBeLessThanOrEqual(PLACES_FONDATRICES_TOTAL);
  });
});
