import { expect, it } from "vitest";
import { textesEnFrancais, type TexteOffre } from "./regles";

it.each(["", "  ", " Rue  du\u00a0Vin 1 "])("ne signale pas une adresse postale ou un lieu vide (%s)", (lieu) => {
  expect(textesEnFrancais(undefined, "de", 0, lieu, "Rue du Vin 1").lieu).toBe(false);
});

it("signale seulement les textes sans traduction relue, même si le nom traduit est identique", () => {
  const t: TexteOffre = { langue: "de", titre: "Besuch", description: "", etat: "relu", options: ["Raclette", " "] };
  expect(textesEnFrancais(t, "de", 2, "Au caveau", "Rue 1")).toEqual({ lieu: true, options: [false, true] });
  expect(textesEnFrancais({ ...t, lieu: "Im Keller", etat: "a_relire" }, "de", 2, "Au caveau", "Rue 1")).toEqual({ lieu: true, options: [true, true] });
  expect(textesEnFrancais({ ...t, lieu: "Im Keller" }, "de", 1, "Au caveau", "Rue 1")).toEqual({ lieu: false, options: [false] });
  expect(textesEnFrancais(undefined, "fr", 1, "Au caveau", "Rue 1")).toEqual({ lieu: false, options: [false] });
});
