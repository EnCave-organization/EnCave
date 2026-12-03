import { describe, expect, it } from "vitest";
import { emailValide, empreinteCode, genererCode, genererJeton, nettoyerCode, normaliserEmail, pageDeDepart, peutAcceder, resteUnProprietaire, suiteSure } from "./regles";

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
  });

  it("ne suit après connexion qu'une adresse de l'application", () => {
    expect(suiteSure("/cave/trois-murets/agenda")).toBe("/cave/trois-murets/agenda");
    expect(suiteSure("https://exemple.ch")).toBeNull();
    expect(suiteSure("//exemple.ch")).toBeNull();
    expect(suiteSure("/r/trois-murets")).toBeNull();
  });

  it("l'accueil commence par l'agenda, les autres par les réservations", () => {
    expect(pageDeDepart("x", "accueil")).toBe("/cave/x/agenda");
    expect(pageDeDepart("x", "bureau")).toBe("/cave/x/reservations");
  });

  it("garde toujours au moins un propriétaire", () => {
    expect(resteUnProprietaire(["bureau", "accueil"])).toBe(false);
    expect(resteUnProprietaire(["proprietaire", "accueil"])).toBe(true);
  });
});
