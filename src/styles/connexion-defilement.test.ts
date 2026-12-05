// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = (f: string) => readFileSync(`src/styles/${f}`, "utf8");
const regle = (source: string, selecteur: string) => source.split("\n").find((l) => l.startsWith(`${selecteur}{`)) ?? "";

describe("défilement des écrans hors application (retour de Sam, premiers pas 2 sur 4)", () => {
  it("le corps de page ne défile pas (il tient dans l'écran) : c'est donc .connexion qui doit défiler", () => {
    expect(regle(css("application.css"), "body")).toContain("overflow:hidden");
    const connexion = regle(css("application.css"), ".connexion");
    expect(connexion).toContain("overflow-y:auto");
    expect(connexion).toContain("min-height:0");
  });

  it("l'inscription centre sans couper le haut quand le contenu dépasse l'écran", () => {
    expect(regle(css("inscription.css"), ".inscription")).toContain("align-items:safe center");
  });
});
