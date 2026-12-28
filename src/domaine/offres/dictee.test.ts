import { describe, expect, it } from "vitest";
import {
  arrondirDuree,
  consignesRemplissage,
  formatAudio,
  horairesDictes,
  modeDicte,
  REGLES_DICTEE,
  saisieDepuisDictee,
  verifierEnregistrement,
  type ExtraitDictee,
} from "./dictee";
import { nouvelleOffre } from "./regles";
import { schemaSaisieOffre } from "./saisie";

const cave = {
  adresse: "Au caveau, 1926 Fully",
  langues: ["fr", "de", "en"] as ("fr" | "de" | "en")[],
  offreTypeDefaut: "degustation" as const,
  offreModePrixDefaut: "par_personne" as const,
  offreDureeMinutesDefaut: 60,
  offrePersonnesMinDefaut: 2,
  offrePersonnesMaxDefaut: 12,
  offreConfirmationDefaut: "immediate" as const,
  offreDelaiMinHeuresDefaut: 2,
  offreAnnulationHeuresDefaut: 24,
  ageMaxEnfant: 12,
  horizonJours: 180,
  demandeDelaiHeures: 48,
};
const vide: ExtraitDictee = {
  type: null, titre: null, description: null, modePrix: null, prixFrancs: null, prixEnfantFrancs: null,
  dureeMinutes: null, personnesMin: null, personnesMax: null, lieu: null, infosPratiques: null, languesParlees: [], horaires: [], options: [],
};

describe("E1.8 — dicter une offre", () => {
  it("reconnaît les formats des navigateurs (Chrome, Safari)", () => {
    expect(formatAudio("audio/webm;codecs=opus")).toBe("webm");
    expect(formatAudio("audio/mp4")).toBe("m4a");
    expect(formatAudio("video/mp4")).toBeNull();
  });

  it("refuse un enregistrement vide, d'un format inconnu ou trop long", () => {
    expect(verifierEnregistrement({ type: "audio/webm", taille: 0 })).toMatch(/vide/);
    expect(verifierEnregistrement({ type: "text/plain", taille: 10 })).toMatch(/format/);
    expect(verifierEnregistrement({ type: "audio/webm", taille: REGLES_DICTEE.poidsMaxOctets + 1 })).toMatch(/trop long/);
    expect(verifierEnregistrement({ type: "audio/ogg", taille: 1000 })).toBeNull();
  });

  it("ramène une durée dictée à la durée proposée la plus proche", () => {
    expect(arrondirDuree(75)).toBe(60);
    expect(arrondirDuree(85)).toBe(90);
    expect(arrondirDuree(null)).toBeNull();
  });

  it("exemple de la maquette : un apéro au caveau, 35 francs, de 6 à 16, une planchette en option", () => {
    const extrait: ExtraitDictee = {
      ...vide,
      type: "evenement",
      titre: "Apéro du vendredi au caveau",
      description: "Trois vins à l'apéro, le vendredi vers dix-huit heures.",
      modePrix: "par_personne",
      prixFrancs: 35,
      dureeMinutes: 90,
      personnesMin: 6,
      personnesMax: 16,
      options: [{ nom: "Planchette", prixFrancs: 18 }],
    };
    const s = schemaSaisieOffre.parse(saisieDepuisDictee(extrait, nouvelleOffre(cave), "Alors, un apéro…"));
    expect(s).toMatchObject({ type: "evenement", prix: 3500, duree: 90, personnesMin: 6, personnesMax: 16 });
    expect(s.options).toEqual([{ nom: "Planchette", prixCentimes: 1800 }]);
    expect(s.lieu).toBe(cave.adresse);
  });

  it("ce qui n'est pas dit vient des réglages de la cave ; sans titre, le début de la dictée", () => {
    const s = schemaSaisieOffre.parse(saisieDepuisDictee(vide, nouvelleOffre(cave), "Visite des vignes. Ensuite…"));
    expect(s).toMatchObject({ titre: "Visite des vignes", type: "degustation", duree: 60, personnesMin: 2, personnesMax: 12, confirmation: "immediate" });
  });

  it("un maximum dicté plus petit que le minimum est ramené au minimum", () => {
    const s = schemaSaisieOffre.parse(saisieDepuisDictee({ ...vide, titre: "T", personnesMin: 8, personnesMax: 4 }, nouvelleOffre(cave), ""));
    expect(s.personnesMax).toBe(8);
  });

  it("les langues nommées remplacent celles de la cave ; rien de dit : celles de la cave", () => {
    // D-179 : un événement dicté n'est jamais confirmé sans la cave, les autres suivent son réglage.
    const confirmation = (type: ExtraitDictee["type"]) => saisieDepuisDictee({ ...vide, titre: "T", type }, { ...nouvelleOffre(cave), confirmation: "immediate" }, "").confirmation;
    expect([confirmation("evenement"), confirmation("visite")]).toEqual(["par_la_cave", "immediate"]);
    const langues = (l: ExtraitDictee["languesParlees"]) => schemaSaisieOffre.parse(saisieDepuisDictee({ ...vide, titre: "T", languesParlees: l }, nouvelleOffre(cave), "")).languesParlees;
    expect(langues(["fr", "de", "de"])).toEqual(["fr", "de"]);
    expect(langues([])).toEqual(["fr", "de", "en"]);
  });

  it("« tous les vendredis à dix-huit heures » : des créneaux, même pour un événement ; un groupe, sur demande, les garde dans ses infos pratiques", () => {
    const infos = (type: ExtraitDictee["type"]) => saisieDepuisDictee({ ...vide, type, infosPratiques: "Venez en train.", horaires: [{ jour: 5, heure: "18:00" }] }, nouvelleOffre(cave), "x").infosPratiques;
    expect(infos("groupe")).toBe("Venez en train. Chaque semaine : vendredi 18:00.");
    expect(infos("evenement")).toBe("Venez en train.");
    expect(modeDicte("evenement", [{ jour: 5, heure: "18:00" }])).toBe("reguliers");
    expect(modeDicte("evenement", [])).toBe("dates");
    expect(modeDicte("groupe", [{ jour: 5, heure: "18:00" }])).toBe("sur_demande");
    expect(infos("degustation")).toBe("Venez en train.");
  });

  it("les horaires compris : un doublon, un jour ou une heure qui n'existe pas sont écartés", () => {
    const h = (jour: number, heure: string) => ({ jour, heure });
    expect(horairesDictes([h(6, "10:00"), h(6, "10:00"), h(0, "10:00"), h(8, "10:00"), h(6, "9h"), h(5, "9:30"), h(5, "9 h 30"), h(6, "matin"), h(6, "25:00"), h(7, "15:30")])).toEqual([h(6, "10:00"), h(6, "09:00"), h(5, "09:30"), h(7, "15:30")]);
  });

  it("les consignes listent les types et les modes de prix du produit", () => {
    const c = consignesRemplissage();
    expect(c).toMatch(/degustation/);
    expect(c).toMatch(/sur_devis/);
    expect(c).toMatch(/N'invente rien/);
    expect(c).toMatch(/Ne le devine jamais/);
  });
});
