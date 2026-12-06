import { describe, expect, it } from "vitest";
import { replier } from "./ics";

const octets = (s: string) => new TextEncoder().encode(s).length;

describe("audit n° 15 — les longues lignes d'un fichier d'agenda (RFC 5545, 3.1)", () => {
  it("75 octets au plus par ligne, la suite précédée d'une espace ; rien ne se perd", () => {
    const ligne = `SUMMARY:${"a".repeat(200)}`;
    const lignes = replier(ligne).split("\r\n");
    expect(lignes.every((l) => octets(l) <= 75)).toBe(true);
    expect(lignes.slice(1).every((l) => l.startsWith(" "))).toBe(true);
    expect(lignes.map((l, i) => (i ? l.slice(1) : l)).join("")).toBe(ligne);
  });

  it("un émoji à la coupure n'est jamais coupé en deux (« Famille Dupont 🍷 » reste lisible dans Google et Outlook)", () => {
    for (let n = 55; n < 75; n++) {
      const ligne = `SUMMARY:${"a".repeat(n)}🍷🍷🍷 Famille Dupont`;
      const lignes = replier(ligne).split("\r\n");
      expect(lignes.every((l) => octets(l) <= 75)).toBe(true);
      expect(lignes.every((l) => !/[\uD800-\uDBFF]$|^ ?[\uDC00-\uDFFF]/.test(l))).toBe(true);
      expect(lignes.map((l, i) => (i ? l.slice(1) : l)).join("")).toBe(ligne);
    }
  });
});
