import { afterEach, describe, expect, it, vi } from "vitest";
import { LIEN_CONNEXION, lienContact, lienOuvrirCave } from "./liens";

afterEach(() => vi.unstubAllEnvs());

describe("liens de la landing", () => {
  it("« Ouvrir ma cave » mène à /inscription, avec ou sans adresse de contact (D-099)", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    expect(lienOuvrirCave()).toBe("/inscription");
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    expect(lienOuvrirCave()).toBe("/inscription");
  });

  it("« Déjà client ? Se connecter » va toujours à /connexion", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    expect(LIEN_CONNEXION).toBe("/connexion");
  });

  it("« Parler à Sam » reste un mailto: simple", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    expect(lienContact()).toBe("mailto:contact@exemple.test");
  });
});
