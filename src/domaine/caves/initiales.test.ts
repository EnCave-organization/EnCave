import { expect, it } from "vitest";
import { initiales } from "./initiales";

it.each([
  ["Cave des Trois Murets", "TM"],
  ["Cave", "C"],
  ["  Domaine   Rouvinez ", "R"],
  ["Cave de l'Adret", "A"],
  ["Domaine d’Uvrier", "U"],
  ["", ""],
])("« %s » → « %s »", (nom, attendu) => expect(initiales(nom)).toBe(attendu));
