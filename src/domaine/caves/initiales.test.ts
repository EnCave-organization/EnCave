import { expect, it } from "vitest";
import { initiales } from "./initiales";

it.each([
  ["Cave des Trois Murets", "TM"],
  ["Cave", "C"],
  ["  Domaine   Rouvinez ", "R"],
  ["", ""],
])("« %s » → « %s »", (nom, attendu) => expect(initiales(nom)).toBe(attendu));
