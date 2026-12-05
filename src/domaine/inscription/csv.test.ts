import { describe, expect, it } from "vitest";
import { enregistrementsCsv, lireCsv } from "./csv";

describe("analyseur CSV du registre", () => {
  it("une ligne avec « a, b » entre guillemets donne un seul champ", () => {
    expect(lireCsv('x,"a, b",y')).toEqual([["x", "a, b", "y"]]);
  });

  it("des guillemets doublés valent un guillemet, un retour à la ligne entre guillemets reste dans le champ", () => {
    expect(lireCsv('a,"il a dit ""oui""",b\n"deux\nlignes",c,d\n')).toEqual([
      ["a", 'il a dit "oui"', "b"],
      ["deux\nlignes", "c", "d"],
    ]);
  });

  it("accepte les fins de ligne Windows et ignore la ligne vide finale", () => {
    expect(lireCsv("a,b\r\nc,d\r\n")).toEqual([
      ["a", "b"],
      ["c", "d"],
    ]);
  });

  it("garde les champs vides", () => {
    expect(lireCsv("a,,c,")).toEqual([["a", "", "c", ""]]);
  });

  it("enregistrementsCsv nomme les champs avec la première ligne", () => {
    expect(enregistrementsCsv("slug,nom\nx,Cave X\ny,\"Cave, Y\"\n")).toEqual([
      { slug: "x", nom: "Cave X" },
      { slug: "y", nom: "Cave, Y" },
    ]);
  });
});
