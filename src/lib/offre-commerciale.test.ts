import { describe, expect, it } from "vitest";
import {
  FORMULES,
  PLACES_FONDATRICES_TOTAL,
  REDUCTION_FONDATEUR,
  ESSAI_JOURS,
  phraseEssai,
  phraseInscription,
  phraseOffreFondatrice,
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

  it("écrit l'offre fondatrice d'une seule façon, avec le nombre de places restantes", () => {
    expect(phraseOffreFondatrice(5)).toBe("Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 5 places fondatrices.");
    expect(phraseOffreFondatrice(1)).toBe("Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 1 place fondatrice.");
    expect(phraseOffreFondatrice()).toBe(phraseOffreFondatrice(placesFondatricesRestantes()));
  });

  it("ne promet plus rien quand il n'y a plus de place fondatrice", () => {
    expect(phraseOffreFondatrice(0)).toBe("Les places fondatrices sont toutes prises.");
  });

  it("annonce à l'inscription les trois mois tant qu'il reste une place, puis seulement l'essai", () => {
    expect(phraseInscription(1)).toBe("Trois mois gratuits au moins pour les cinq premières caves, 30 jours pour les suivantes. Sans carte.");
    expect(phraseInscription(0)).toBe("30 jours gratuits, sans carte.");
  });

  it("écrit l'essai : 30 jours, sans carte", () => {
    expect(ESSAI_JOURS).toBe(30);
    expect(phraseEssai()).toBe("Pour les caves suivantes : 30 jours d'essai, sans carte.");
  });
});
