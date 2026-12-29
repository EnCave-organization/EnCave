import { expect, it } from "vitest";
import { avecArticle } from "./article";

// Le premier mot du titre donne l'article ; un mot inconnu garde des guillemets, justes dans tous les cas.
it.each([
  ["Dégustation dans les vignes", "à la ", "Dégustation dans les vignes"],
  ["Atelier assemblage", "à l'", "Atelier assemblage"],
  ["Repas", "au ", "Repas"],
  ["Caves ouvertes", "aux ", "Caves ouvertes"],
  ["Brisolée et vins de la chasse", "à ", "« Brisolée et vins de la chasse »"],
])("%s", (titre, article, nom) => {
  expect(avecArticle(titre)).toEqual({ article, nom: nom.replace("« ", "«\u00a0").replace(" »", "\u00a0»") });
});
