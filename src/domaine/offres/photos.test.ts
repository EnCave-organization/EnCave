import { describe, expect, it } from "vitest";
import { cheminPhoto, REGLES_PHOTOS, verifierPhoto } from "./photos";

describe("E1.6 — règles des photos", () => {
  it("accepte une photo JPEG légère", () => {
    expect(verifierPhoto({ type: "image/jpeg", taille: 300_000 }, 0)).toBeNull();
  });
  it("refuse un format que le navigateur du visiteur n'affiche pas partout", () => {
    expect(verifierPhoto({ type: "image/heic", taille: 300_000 }, 0)).toMatch(/format/);
  });
  it("refuse au-delà du maximum par offre", () => {
    expect(verifierPhoto({ type: "image/png", taille: 1 }, REGLES_PHOTOS.maxParOffre)).toMatch(/au plus/);
  });
  it("refuse un fichier vide ou trop lourd", () => {
    expect(verifierPhoto({ type: "image/webp", taille: 0 }, 0)).toMatch(/vide/);
    expect(verifierPhoto({ type: "image/webp", taille: REGLES_PHOTOS.poidsMaxOctets + 1 }, 0)).toMatch(/lourde/);
  });
  it("range le fichier par cave et par offre", () => {
    expect(cheminPhoto("c", "o", "image/webp")).toBe("caves/c/offres/o/photo.webp");
  });
});
