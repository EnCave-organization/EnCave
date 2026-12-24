import { expect, it } from "vitest";
import { avisInscription, publicationAutomatique } from "./validation";

it("la concordance dépend du site du registre et distingue un site absent", () => {
  expect(avisInscription("Cave A", "a", "a@cave.ch", "https://www.cave.ch", true)).toContain("Domaine concordant : oui");
  expect(avisInscription("Cave A", "a", "a@autre.ch", "https://cave.ch", false)).toContain("Domaine concordant : non");
  expect(avisInscription("Cave A", "a", "a@autre.ch", null, false)).toContain("sans site au registre");
});

it("l'alerte précise la décision", () => {
  expect(avisInscription("A", "a", "a@cave.ch", "https://cave.ch", true)).toContain("publiée automatiquement");
  expect(avisInscription("A", "a", "a@gmail.com", null, false)).toContain("en attente");
});

it("une seule fiche, un domaine propre et une session prouvée sont nécessaires", () => {
  const fiche = { slug: "prive", site: "https://www.prive.ch" };
  const email = "contact@prive.ch";
  expect(publicationAutomatique(email, true, fiche, [fiche])).toBe(true);
  expect(publicationAutomatique(email, false, fiche, [fiche])).toBe(false);
  expect(publicationAutomatique(email, true, fiche, [fiche, { slug: "autre", site: "https://visites.prive.ch" }])).toBe(false);
  for (const slug of ["bourgeoisie-de-grimentz", "domaine-de-chateauneuf", "sonneur", "satellites-of-love", "caveau-des-vignerons"]) {
    expect(publicationAutomatique(email, true, { ...fiche, slug }, [{ ...fiche, slug }])).toBe(false);
  }
});

it("l'alerte respecte la décision même si le domaine concorde", () => {
  expect(avisInscription("A", "a", "a@cave.ch", "https://cave.ch", false)).toContain("en attente");
});
