import { describe, expect, it } from "vitest";
import { peutAcceder } from "./regles";

describe("E2.6 — la partie « agendas »", () => {
  it("le propriétaire et le bureau relient leurs agendas", () => {
    expect(peutAcceder("proprietaire", "agendas")).toBe(true);
    expect(peutAcceder("bureau", "agendas")).toBe(true);
  });
  it("l'accueil n'a pas l'onglet", () => {
    expect(peutAcceder("accueil", "agendas")).toBe(false);
  });
});
