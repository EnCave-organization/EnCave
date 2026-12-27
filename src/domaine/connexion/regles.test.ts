import { describe, expect, it } from "vitest";
import { adresseDeTest, codeAffiche, emailValide, essaiPermis, empreinteCode, genererCode, genererJeton, nettoyerCode, normaliserEmail, pageDeDepart, peutAcceder, resteUnProprietaire, suiteSure } from "./regles";

describe("connexion : règles", () => {
  it("compare les adresses sans majuscules ni espaces", () => {
    expect(normaliserEmail("  Claire@Trois-Murets.CH ")).toBe("claire@trois-murets.ch");
    expect(emailValide("claire@trois-murets.ch")).toBe(true);
    expect(emailValide("claire@")).toBe(false);
    expect(emailValide("cl aire@x.ch")).toBe(false);
  });

  it("tire un code de six chiffres et ne garde que son empreinte, liée à l'adresse", () => {
    for (let i = 0; i < 50; i++) expect(genererCode()).toMatch(/^\d{6}$/);
    expect(empreinteCode("a@b.ch", "123456")).not.toBe(empreinteCode("c@d.ch", "123456"));
    expect(empreinteCode("A@b.ch", "123456")).toBe(empreinteCode("a@b.ch", "123456"));
    expect(genererJeton()).not.toBe(genererJeton());
  });

  it("lit un code tapé avec des espaces", () => {
    expect(nettoyerCode(" 123 456 ")).toBe("123456");
  });

  it("section 9 : chaque rôle n'entre que là où il a droit", () => {
    expect(peutAcceder("proprietaire", "equipe")).toBe(true);
    expect(peutAcceder("bureau", "equipe")).toBe(false);
    expect(peutAcceder("bureau", "offres")).toBe(true);
    expect(peutAcceder("bureau", "module")).toBe(false);
    expect(peutAcceder("accueil", "agenda")).toBe(true);
    expect(peutAcceder("accueil", "arrivees")).toBe(true);
    expect(peutAcceder("accueil", "gerer_reservations")).toBe(false);
    expect(peutAcceder("accueil", "offres")).toBe(false);
    expect(peutAcceder("bureau", "demandes")).toBe(true);
    expect(peutAcceder("accueil", "demandes")).toBe(false);
    expect(peutAcceder("accueil", "assistant")).toBe(true);
    expect(peutAcceder("bureau", "reglages_assistant")).toBe(false);
    expect(peutAcceder("proprietaire", "donnees")).toBe(true);
    expect(peutAcceder("bureau", "donnees")).toBe(false);
    expect(peutAcceder("accueil", "donnees")).toBe(false);
  });

  it("ne suit après connexion qu'une adresse de l'application", () => {
    expect(suiteSure("/cave/trois-murets/agenda")).toBe("/cave/trois-murets/agenda");
    expect(suiteSure("/valider")).toBe("/valider");
    expect(suiteSure("/valider/../autre")).toBeNull();
    expect(suiteSure("https://exemple.ch")).toBeNull();
    expect(suiteSure("//exemple.ch")).toBeNull();
    expect(suiteSure("/r/trois-murets")).toBeNull();
  });

  it("l'accueil commence par l'agenda, les autres par les réservations", () => {
    expect(pageDeDepart("x")).toBe("/cave/x/aujourdhui");
  });

  it("garde toujours au moins un propriétaire", () => {
    expect(resteUnProprietaire(["bureau", "accueil"])).toBe(false);
    expect(resteUnProprietaire(["proprietaire", "accueil"])).toBe(true);
  });
});

describe("adresse de test et code à l'écran (D-099)", () => {
  it("adresseDeTest : seulement le domaine réservé .example", () => {
    expect(adresseDeTest("a@b.example")).toBe(true);
    expect(adresseDeTest(" A@B.EXAMPLE ")).toBe(true);
    expect(adresseDeTest("a@b.ch")).toBe(false);
    expect(adresseDeTest("a@example.com")).toBe(false);
  });

  it("le code ne s'affiche que pour une cave de démonstration, ou une adresse .example en mode essai", () => {
    const demo = [{ demonstration: true }];
    const vraie = [{ demonstration: false }];
    expect(codeAffiche(demo, "claire@trois-murets.example", {})).toBe(true);
    expect(codeAffiche([...demo, ...vraie], "x@y.ch", {})).toBe(false);
    // Piège : « every » vaut vrai sur une liste vide.
    expect(codeAffiche([], "x@exemple.ch", { ENCAVE_DEMO: "oui" })).toBe(false);
    expect(codeAffiche([], "x@exemple.example", {})).toBe(false);
    expect(codeAffiche([], "x@exemple.example", { ENCAVE_DEMO: "oui" })).toBe(true);
  });
});

it("même membre de la démo, une vraie adresse ne voit jamais son code", () => {
  expect(codeAffiche([{ demonstration: true }], "contact@provins.ch", { ENCAVE_DEMO: "oui" })).toBe(false);
  expect(codeAffiche([{ demonstration: false }], "a@cave.example", { ENCAVE_DEMO: "oui" })).toBe(false);
});

it("en production, aucun code ne s'affiche et aucune adresse d'essai n'est acceptée, même pour la démo", () => {
  const env = { ENCAVE_ENV: "production", ENCAVE_DEMO: "oui" };
  expect(codeAffiche([{ demonstration: true }], "claire@trois-murets.example", env)).toBe(false);
  expect(codeAffiche([], "x@exemple.example", env)).toBe(false);
  expect(essaiPermis("x@exemple.example", env)).toBe(false);
  expect(codeAffiche([{ demonstration: true }], "claire@trois-murets.example", { ENCAVE_ENV: "dev" })).toBe(true);
  expect(essaiPermis("x@exemple.example", { ENCAVE_ENV: "dev", ENCAVE_DEMO: "oui" })).toBe(true);
});
