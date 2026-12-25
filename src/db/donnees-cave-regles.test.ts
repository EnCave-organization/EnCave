// @vitest-environment node
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { avertissement, contactRecherche, fichesLiees, sansSecrets, verifierDossier } from "./donnees-cave";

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
      fluxJeton: jeton, jeton, cleSoumission: "0b7c1f0e-1111-4222-8333-444455556666", empreinteSoumission: "secrète", url: "gardée", details: { compte: "acct_1", mot: "voici " + jeton }, le: new Date("2026-12-01T00:00:00Z"),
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

describe("effacement : les fiches probablement liées", () => {
  const fiche = (id: string, nom: string, email: string | null, telephone: string | null) => ({ id, nom, email, telephone });
  const anna = fiche("1", "Anna Müller", "anna.muller@exemple.ch", "+41791234567");

  it("signale le même téléphone, le même nom sans accents, l'e-mail proche, et dit pourquoi", () => {
    const liees = fichesLiees(
      [anna, fiche("2", "A. M.", null, "+41791234567"), fiche("3", "anna  muller", null, "+41270000000"), fiche("4", "Autre", "annamuller+cave@autre.ch", null), fiche("5", "Jean", "jean@exemple.ch", "+41780000000")],
      [anna],
    );
    expect(liees.map((f) => [f.id, f.raisons])).toEqual([["2", ["même téléphone"]], ["3", ["même nom"]], ["4", ["e-mail proche"]]]);
  });

  it("aucune fiche trouvée : aucune fiche liée", () => {
    expect(fichesLiees([anna], [])).toEqual([]);
  });
});

describe("effacement : une visite à venir", () => {
  const visite = { date: "2026-12-08", heure: "10:00", statut: "confirmee" };

  it("dit que le visiteur ne pourra plus annuler en ligne", () => {
    expect(avertissement(visite, "2026-12-01")).toBe("visite à venir le 2026-12-08 à 10:00 : le visiteur ne pourra plus annuler en ligne");
  });

  it("rien pour une visite passée, annulée ou déjà venue", () => {
    expect(avertissement(visite, "2026-12-09")).toBe("");
    for (const statut of ["annulee_cave", "venue", "absente"]) expect(avertissement({ ...visite, statut }, "2026-12-01")).toBe("");
  });
});
