import { afterEach, describe, expect, it, vi } from "vitest";
import { LIEN_CONNEXION, lienContact, lienOuvrirCave } from "./liens";

afterEach(() => vi.unstubAllEnvs());

describe("liens de la landing", () => {
  it("« Ouvrir ma cave » reste sur /connexion tant que l'adresse de contact n'est pas donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    expect(lienOuvrirCave()).toBe("/connexion");
  });

  it("« Ouvrir ma cave » écrit à l'adresse de contact, avec un objet encodé, quand elle est donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    expect(lienOuvrirCave()).toBe("mailto:contact@exemple.test?subject=Ouvrir%20ma%20cave%20sur%20EnCave");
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
