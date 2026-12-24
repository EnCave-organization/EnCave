// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { contactRecherche, sansSecrets, verifierDossier } from "./donnees-cave";

const racine = mkdtempSync(join(tmpdir(), "encave-export-"));
afterAll(() => rmSync(racine, { recursive: true, force: true }));

describe("export : le dossier", () => {
  it("refuse le dépôt, même un sous-dossier pas encore créé", () => {
    expect(() => verifierDossier(join(process.cwd(), "export", "cave"))).toThrow(/dépôt/);
  });

  it("refuse un dossier d'un autre dépôt Git (ou d'une autre copie)", () => {
    mkdirSync(join(racine, "copie"));
    writeFileSync(join(racine, "copie", ".git"), "gitdir: ailleurs");
    expect(() => verifierDossier(join(racine, "copie", "export"))).toThrow(/dépôt/);
  });

  it("refuse un dossier qui contient déjà quelque chose", () => {
    mkdirSync(join(racine, "plein"));
    writeFileSync(join(racine, "plein", "a.txt"), "x");
    expect(() => verifierDossier(join(racine, "plein"))).toThrow(/vide/);
  });

  it("accepte un dossier neuf hors de tout dépôt", () => {
    expect(verifierDossier(join(racine, "neuf"))).toContain("neuf");
  });
});

describe("export : les secrets", () => {
  it("retire les jetons et identifiants de prestataire, à toute profondeur", () => {
    const jeton = "a".repeat(64);
    const net = sansSecrets({
      fluxJeton: jeton, jeton, url: "gardée", details: { compte: "acct_1", mot: "voici " + jeton }, le: new Date("2026-12-01T00:00:00Z"),
    });
    expect(net).toEqual({ url: "gardée", details: { mot: "voici [jeton retiré]" }, le: new Date("2026-12-01T00:00:00Z") });
  });
});

describe("effacement : le contact demandé", () => {
  it("normalise l'e-mail et le téléphone comme à la saisie", () => {
    expect(contactRecherche(" Anna@Exemple.ch ")).toEqual({ email: "anna@exemple.ch", telephone: null });
    expect(contactRecherche("079 123 45 67")).toEqual({ email: null, telephone: "+41791234567" });
  });

  it("refuse un numéro incomplet, un nom ou le vide", () => {
    for (const v of ["079", "Anna Müller", "", "@"]) expect(() => contactRecherche(v)).toThrow(/e-mail ou un numéro/);
  });
});
