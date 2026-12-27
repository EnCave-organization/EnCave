import { expect, it } from "vitest";
import { telephoneCsv, texteCsv } from "./csv";

it("un numéro sort avec des espaces et tous ses chiffres, sans apostrophe", () => {
  const cas = {
    "+41791234567": "+41 79 123 45 67",
    "0791234567": "079 123 45 67",
    "+33612345678": "+33 6 12 34 56 78",
    "+4915123456789": "+49 1 51 23 45 67 89",
    "+390612345678": "+39 06 12 34 56 78",
    "+4232351234": "+423 2 35 12 34",
    "+352621123456": "+352 6 21 12 34 56",
    "+12125551234": "+1 21 25 55 12 34",
  };
  for (const [saisi, attendu] of Object.entries(cas)) {
    expect(telephoneCsv(saisi)).toBe(attendu);
    expect(attendu.replaceAll(" ", "")).toBe(saisi);
    // Un dernier groupe de trois chiffres se lirait comme des milliers dans Excel.
    expect(attendu).toMatch(/ \d{2}$/);
  }
});

it("un faux numéro reçoit l'apostrophe, un numéro vide donne une cellule vide", () => {
  expect(telephoneCsv("=CMD()")).toBe("'=CMD()");
  expect(telephoneCsv("+41791234567=1+1")).toBe("'+41791234567=1+1");
  expect(telephoneCsv(null)).toBe("");
  expect(telephoneCsv("")).toBe("");
});

it("accents, point-virgule, guillemet et retour à la ligne tiennent dans un seul champ", () => {
  expect(texteCsv('Zoé ; dit "oui"\r\nœuf')).toBe('"Zoé ; dit ""oui""\r\nœuf"');
});
