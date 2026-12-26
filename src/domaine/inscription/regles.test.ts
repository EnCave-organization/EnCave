import { describe, expect, it } from "vitest";
import {
  candidatsDeSlug,
  domaineCorrespond,
  pageApresOuverture,
  languesDuRegistre,
  motsDeRecherche,
  normaliserSite,
  rechercheDe,
  slugDepuisNom,
  validerOuverture,
} from "./regles";

describe("langues d'une fiche du registre", () => {
  it.each([
    ["DE / EN / FR", ["de", "en", "fr"]],
    ["FR", ["fr"]],
    ["", []],
    ["IT / FR", ["fr"]],
  ])("« %s » donne %j", (brut, attendu) => {
    expect(languesDuRegistre(brut)).toEqual(attendu);
  });
});

describe("slug d'une cave", () => {
  it.each([
    ["Cave des Trois Murets", "trois-murets"],
    ["Domaine du Mont d'Or", "mont-d-or"],
    ["Cave de l'Étoile", "etoile"],
    ["Cave", "cave"],
    ["???", "cave"],
  ])("« %s » donne %s", (nom, slug) => {
    expect(slugDepuisNom(nom)).toBe(slug);
  });

  it("le slug n'a que des minuscules, des chiffres et des tirets, et une longueur bornée", () => {
    const s = slugDepuisNom("Cave Æ ñ " + "très long ".repeat(20));
    expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(s.length).toBeLessThanOrEqual(40);
  });

  it("candidats pour « Cave des Trois Murets » à Sion", () => {
    expect(candidatsDeSlug("Cave des Trois Murets", "Sion", 5)).toEqual([
      "trois-murets",
      "trois-murets-sion",
      "trois-murets-sion-2",
      "trois-murets-sion-3",
      "trois-murets-sion-4",
    ]);
  });

  it("sans commune lisible, les candidats se numérotent", () => {
    expect(candidatsDeSlug("Cave des Trois Murets", "???", 3)).toEqual(["trois-murets", "trois-murets-2", "trois-murets-3"]);
  });
});

describe("ouvrir ma cave : saisie", () => {
  const bonne = { nom: "Cave des Trois Murets", commune: "Fully", site: "", prenom: "Claire", nomFamille: "Dorsaz", conditions: true };

  it("une saisie complète est acceptée et nettoyée", () => {
    const r = validerOuverture({ ...bonne, nom: "  Cave des Trois Murets ", site: "www.ta-cave.ch" });
    expect(r).toEqual({
      ok: true,
      saisie: { nom: "Cave des Trois Murets", commune: "Fully", site: "https://www.ta-cave.ch", prenom: "Claire", nomFamille: "Dorsaz" },
    });
  });

  it("nom, commune, prénom vides et case non cochée : une erreur par champ", () => {
    const r = validerOuverture({ nom: " ", commune: "", site: "", prenom: "", nomFamille: "", conditions: false });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erreurs).toEqual({
      nom: "Écris le nom de ta cave.",
      commune: "Écris ta commune.",
      prenom: "Écris ton prénom.",
      nomFamille: "Écris ton nom.",
      conditions: "Coche la case pour ouvrir ta cave.",
    });
  });

  it("un site qui n'en est pas un est refusé, avec son message", () => {
    const r = validerOuverture({ ...bonne, site: "pas un site" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erreurs).toEqual({ site: "Ce site n'a pas l'air d'une adresse web (www.ta-cave.ch)." });
  });

  it("des champs trop longs sont refusés", () => {
    const r = validerOuverture({ ...bonne, nom: "x".repeat(200) });
    expect(r.ok).toBe(false);
  });
});

describe("site web", () => {
  it.each([
    ["www.ta-cave.ch", "https://www.ta-cave.ch"],
    ["https://x.ch", "https://x.ch"],
    ["  http://x.ch/vins ", "http://x.ch/vins"],
    ["", ""],
  ])("« %s » donne « %s »", (saisi, attendu) => {
    expect(normaliserSite(saisi)).toBe(attendu);
  });

  it.each(["pas un site", "x", "javascript:alert(1)", "http://", "a b.ch"])("« %s » est refusé", (saisi) => {
    expect(normaliserSite(saisi)).toBeNull();
  });
});

describe("recherche dans le registre", () => {
  it("sans accents ni majuscules, mots séparés", () => {
    expect(rechercheDe("Cave de l'Étoile", "Sierre")).toBe("cave de l etoile sierre");
    expect(motsDeRecherche("  ÉTOILE   sierre ")).toEqual(["etoile", "sierre"]);
  });

  it("moins de 2 caractères ou plus de 60 : refusé", () => {
    expect(motsDeRecherche("a")).toBeNull();
    expect(motsDeRecherche(" a ")).toBeNull();
    expect(motsDeRecherche("x".repeat(61))).toBeNull();
    expect(motsDeRecherche("ma")).toEqual(["ma"]);
  });
});

describe("domaine de l'e-mail et du site", () => {
  it("le domaine de l'e-mail est celui du site (www ou sous-domaine compris)", () => {
    expect(domaineCorrespond("claire@ta-cave.ch", "https://www.ta-cave.ch/vins")).toBe(true);
    expect(domaineCorrespond("claire@mail.ta-cave.ch", "https://ta-cave.ch")).toBe(true);
    expect(domaineCorrespond("claire@gmail.com", "https://ta-cave.ch")).toBe(false);
    expect(domaineCorrespond("claire@ta-cave.ch", null)).toBe(false);
    expect(domaineCorrespond("claire@ta-cave.ch", "")).toBe(false);
  });
});

describe("après l'ouverture", () => {
  it("la personne arrive au premier des quatre premiers pas, « Ta cave »", () => {
    expect(pageApresOuverture("trois-murets")).toBe("/premiers-pas/trois-murets/cave");
  });
});

it.each([
  ["a@CAVE.CH", "www.cave.ch", true],
  ["a@cave.co.uk", "visite.cave.co.uk", true],
  ["a@cave.ch.evil.com", "cave.ch", false],
  ["a@xcave.ch", "cave.ch", false],
  ["a@autre.co.uk", "cave.co.uk", false],
  ["a@gmail.com", "gmail.com", false],
  ["a@mail.bluewin.ch", "www.bluewin.ch", false],
  ["a@outlook.com", "outlook.com", false],
  ["a@autre.github.io", "cave.github.io", false],
  ["a@co.uk", "co.uk", false],
  ["a@cave.ch@evil.com", "cave.ch", false],
  ["a@cave.ch", "cave.ch.evil.com", false],
] as const)("D-125 : %s et %s", (email, site, attendu) => {
  expect(domaineCorrespond(email, "https://" + site)).toBe(attendu);
});

it.each(["freesurf.ch", "netplus.ch", "edu.vs.ch", "vs.ch", "admin.ch", "valdanniviers.ch", "facebook.com", "instagram.com", "cave.jimdofree.com", "cave.business.site", "gmx.net", "proton.me"])("aucune preuve via %s", domaine => {
  expect(domaineCorrespond("contact@" + domaine, "https://" + domaine)).toBe(false);
});
