import { expect, it } from "vitest";
import { avisInscription } from "./validation";

it("la concordance dépend du site du registre et distingue un site absent", () => {
  expect(avisInscription("Cave A", "a", "a@cave.ch", "https://www.cave.ch")).toContain("Domaine concordant : oui");
  expect(avisInscription("Cave A", "a", "a@autre.ch", "https://cave.ch")).toContain("Domaine concordant : non");
  expect(avisInscription("Cave A", "a", "a@autre.ch", null)).toContain("sans site au registre");
});

it("l'alerte précise la décision", () => {
  expect(avisInscription("A", "a", "a@cave.ch", "https://cave.ch")).toContain("publiée automatiquement");
  expect(avisInscription("A", "a", "a@gmail.com", null)).toContain("en attente");
});
