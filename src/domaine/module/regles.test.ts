import { describe, expect, it } from "vitest";
import {
  attenteAvantVerification,
  couleurValide,
  creneauVisible,
  delaiReponse,
  empreinte,
  issueEnLigne,
  langueDuModule,
  refusCreneau,
  signerFormulaire,
  texteSurCouleur,
  verifierFormulaire,
} from "./regles";
import { TEXTES_MODULE } from "./textes";

const offre = { personnesMin: 1, personnesMax: 12 };
const ouvert = { etat: "ouvert" as const, restantes: 5, date: "2026-12-08" };

describe("issue d'une réservation en ligne (E5, E1.9, E3.8)", () => {
  it("immédiate, validée par la cave, sur devis, sur demande", () => {
    expect(issueEnLigne({ confirmation: "immediate", modePrix: "par_personne", modeDisponibilite: "reguliers" })).toEqual({ statut: "confirmee", devis: null, type: "confirmee" });
    expect(issueEnLigne({ confirmation: "par_la_cave", modePrix: "par_personne", modeDisponibilite: "reguliers" })).toEqual({ statut: "demandee", devis: null, type: "demande" });
    expect(issueEnLigne({ confirmation: "immediate", modePrix: "sur_devis", modeDisponibilite: "reguliers" })).toEqual({ statut: "demandee", devis: "a_chiffrer", type: "devis" });
    expect(issueEnLigne({ confirmation: "immediate", modePrix: "gratuit", modeDisponibilite: "sur_demande" }).statut).toBe("demandee");
  });
});

describe("créneau revérifié pour le visiteur (règle E5)", () => {
  it("ouvert et assez de places : accepté", () => {
    expect(refusCreneau(ouvert, 2, offre, "2027-06-01")).toBeNull();
  });
  it("trop proche, bloqué, fermé, occupé, passé : indisponible (le visiteur ne force jamais)", () => {
    for (const etat of ["trop_proche", "bloque", "ferme", "occupe", "passe"] as const) {
      expect(refusCreneau({ ...ouvert, etat }, 2, offre, "2027-06-01")).toBe("indisponible");
    }
  });
  it("complet ou pas assez de places", () => {
    expect(refusCreneau({ ...ouvert, etat: "complet", restantes: 0 }, 1, offre, "2027-06-01")).toBe("places");
    expect(refusCreneau(ouvert, 6, offre, "2027-06-01")).toBe("places");
  });
  it("au-delà de l'horizon, hors grille, créneau absent", () => {
    expect(refusCreneau(ouvert, 2, offre, "2026-12-07")).toBe("indisponible");
    expect(refusCreneau({ ...ouvert, horsGrille: true }, 2, offre, "2027-06-01")).toBe("indisponible");
    expect(refusCreneau(undefined, 2, offre, "2027-06-01")).toBe("indisponible");
  });
  it("nombre de personnes hors des bornes de l'offre", () => {
    expect(refusCreneau(ouvert, 0, offre, "2027-06-01")).toBe("personnes");
    expect(refusCreneau(ouvert, 2, { personnesMin: 4, personnesMax: 12 }, "2027-06-01")).toBe("personnes");
    expect(refusCreneau(ouvert, 13, offre, "2027-06-01")).toBe("personnes");
  });
  it("le visiteur voit les créneaux ouverts et complets, pas le reste", () => {
    expect(creneauVisible({ etat: "complet" })).toBe(true);
    expect(creneauVisible({ etat: "trop_proche" })).toBe(false);
    expect(creneauVisible({ etat: "ouvert", horsGrille: true })).toBe(false);
  });
});

describe("langue du module (E5.4)", () => {
  it("demandée par le site, si la cave la propose", () => {
    expect(langueDuModule("de", "fr-CH", ["fr", "de"])).toBe("de");
    expect(langueDuModule("de-CH", null, ["fr", "de"])).toBe("de");
  });
  it("sinon le navigateur, selon ses préférences", () => {
    expect(langueDuModule(null, "it-CH,de-CH;q=0.8,en;q=0.9", ["fr", "de", "en"])).toBe("en");
    expect(langueDuModule("it", "de-CH,de;q=0.9", ["fr", "de"])).toBe("de");
  });
  it("une langue que la cave ne propose pas : la première de la cave", () => {
    expect(langueDuModule("en", "en-GB", ["fr", "de"])).toBe("fr");
    expect(langueDuModule(null, null, ["de", "fr"])).toBe("de");
  });
});

describe("couleur de la cave (E5.5)", () => {
  it("format", () => {
    expect(couleurValide("#8a1c2c")).toBe(true);
    expect(couleurValide("#fff")).toBe(false);
    expect(couleurValide("rouge")).toBe(false);
    expect(couleurValide("#12345")).toBe(false);
  });
  it("texte clair sur une couleur foncée, foncé sur une couleur claire", () => {
    expect(texteSurCouleur("#8a1c2c", "#ffffff", "#1c1917")).toBe("#ffffff");
    expect(texteSurCouleur("#f2d16b", "#ffffff", "#1c1917")).toBe("#1c1917");
  });
});

describe("protection contre les robots (E5.8)", () => {
  const r = { delaiMinSecondes: 3, delaiMaxMinutes: 120 };
  const affiche = new Date("2026-12-01T08:00:00Z");
  const plus = (ms: number) => new Date(affiche.getTime() + ms);
  it("jeton valable après le délai minimum", () => {
    expect(verifierFormulaire(signerFormulaire(affiche, "k"), plus(5_000), "k", r)).toBe("ok");
  });
  it("trop vite, trop tard", () => {
    expect(verifierFormulaire(signerFormulaire(affiche, "k"), plus(1_000), "k", r)).toBe("trop_vite");
    expect(verifierFormulaire(signerFormulaire(affiche, "k"), plus(121 * 60_000), "k", r)).toBe("expire");
  });
  it("le minuteur du serveur peut se réveiller une milliseconde trop tôt", () => {
    const jeton = signerFormulaire(affiche, "k");
    const attente = attenteAvantVerification(jeton, plus(2_999), "k", r);
    expect(verifierFormulaire(jeton, plus(2_999 + attente - 1), "k", r)).toBe("ok");
  });
  it("un humain trop rapide (remplissage automatique) attend le reste du délai au lieu d'être refusé", () => {
    expect(attenteAvantVerification(signerFormulaire(affiche, "k"), plus(1_000), "k", r)).toBe(2_020);
    expect(attenteAvantVerification(signerFormulaire(affiche, "k"), plus(5_000), "k", r)).toBe(0);
    expect(attenteAvantVerification(signerFormulaire(affiche, "autre"), plus(1_000), "k", r)).toBe(0);
    expect(attenteAvantVerification("", plus(1_000), "k", r)).toBe(0);
  });
  it("absent, falsifié, signé avec une autre clé", () => {
    expect(verifierFormulaire("", plus(5_000), "k", r)).toBe("faux");
    const [t] = signerFormulaire(affiche, "k").split(".");
    expect(verifierFormulaire(`${Number(t) - 60_000}.${signerFormulaire(affiche, "k").split(".")[1]}`, plus(5_000), "k", r)).toBe("faux");
    expect(verifierFormulaire(signerFormulaire(affiche, "autre"), plus(5_000), "k", r)).toBe("faux");
  });
  it("empreinte propre à la cave, insensible à la casse, sans l'adresse en clair", () => {
    const a = empreinte("cave-a", "Anna@Example.com", "k");
    expect(a).toBe(empreinte("cave-a", "anna@example.com ", "k"));
    expect(a).not.toBe(empreinte("cave-b", "anna@example.com", "k"));
    expect(a).not.toContain("anna");
  });
});

describe("textes du module (E5.4, section 12)", () => {
  it("chaque langue a la mention d'âge légal et le même nombre d'étapes", () => {
    for (const l of ["fr", "de", "en"] as const) {
      expect(TEXTES_MODULE[l].age(18)).toMatch(/18/);
      expect(TEXTES_MODULE[l].etapes).toHaveLength(4);
    }
  });
  it("l'allemand ne contient aucun mot français de l'interface", () => {
    const valeurs = (o: unknown): string[] => (typeof o === "string" ? [o] : typeof o === "function" ? [String(o(2, 3))] : Object.values(o as object).flatMap(valeurs));
    const de = valeurs(TEXTES_MODULE.de).join(" ");
    for (const mot of ["Réserver", "personnes", "Annulation", "Confirmation", "cave "]) expect(de).not.toContain(mot);
  });
});

describe("progression du visiteur, dans sa langue (D-090)", () => {
  it("nomme l'étape en cours sur le total", () => {
    expect(TEXTES_MODULE.fr.etapeSur(2, 4)).toBe("Étape 2 sur 4");
    expect(TEXTES_MODULE.de.etapeSur(2, 4)).toBe("Schritt 2 von 4");
    expect(TEXTES_MODULE.en.etapeSur(2, 4)).toBe("Step 2 of 4");
  });
});

describe("La semaine des testeurs : le délai de réponse annoncé au visiteur (S7, S10)", () => {
  it("l'allemand prend le datif après « innert »", () => {
    expect(TEXTES_MODULE.de.parLaCave(48)).toBe("Der Weinkeller bestätigt Ihre Anfrage innert 2 Tagen.");
    expect(TEXTES_MODULE.de.demandeTexte(72)).toContain("innert 3 Tagen.");
    expect(TEXTES_MODULE.de.parLaCave(24)).toContain("innert 24 Stunden.");
    expect(TEXTES_MODULE.de.annulation(48)).toContain("bis 2 Tage vorher");
  });
  it("visite avant la fin du délai : pas de délai promis ; sinon, le délai de la cave", () => {
    const soir = new Date("2026-12-25T19:00:00Z");
    expect(delaiReponse("2026-12-26", "10:00", 48, soir)).toBeNull();
    expect(delaiReponse("2026-12-27", "19:59", 48, soir)).toBeNull();
    expect(delaiReponse("2026-12-27", "20:00", 48, soir)).toBe(48);
  });
  it.each([
    ["fr", "La cave confirme votre demande avant la visite.", "La cave vous répond avant la visite."],
    ["de", "Der Weinkeller bestätigt Ihre Anfrage vor dem Besuch.", "Der Weinkeller antwortet Ihnen vor dem Besuch."],
    ["en", "The cellar confirms your request before the visit.", "The cellar will reply before the visit."],
  ] as const)("%s : la cave confirme avant la visite", (l, formulaire, fin) => {
    expect(TEXTES_MODULE[l].parLaCave(null)).toBe(formulaire);
    expect(TEXTES_MODULE[l].demandeTexte(null)).toContain(fin);
  });
});
