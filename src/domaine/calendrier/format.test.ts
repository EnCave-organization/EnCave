import { afterEach, describe, expect, it } from "vitest";
import { avecAnnee, heureParlee, jourParle, personnesParlees, quandParle, libellePlage, libelleEtatCreneau, libelleJour, libelleJourRelatif, libellePuceJour, libelleMois, libelleSemaine } from "./format";

describe("dates du calendrier à l'écran", () => {
  it("jours, mois, semaines", () => {
    expect(libelleJour("2026-12-08")).toBe("Mardi 8 décembre");
    expect(libellePlage("2026-12-24", "2027-01-04")).toBe("Du jeudi 24 décembre au lundi 4 janvier");
    expect(libellePlage("2026-12-24", "2026-12-24")).toBe("Jeudi 24 décembre");
    expect(libelleJourRelatif("2026-12-08", "2026-12-08")).toBe("Aujourd'hui");
    expect(libelleJourRelatif("2026-12-09", "2026-12-08")).toBe("Demain");
    expect(libelleMois("2026-12-15")).toBe("Décembre 2026");
    expect(libelleSemaine("2026-12-07")).toBe("Semaine du 7 au 13 décembre");
    expect(libelleSemaine("2026-12-28")).toBe("Semaine du 28 décembre au 3 janvier");
  });
  it("pastille d'un jour (saisie d'une réservation) : « Auj. », « Demain », puis « Sam 12 »", () => {
    expect(libellePuceJour("2026-12-05", "2026-12-05")).toBe("Auj.");
    expect(libellePuceJour("2026-12-06", "2026-12-05")).toBe("Demain");
    expect(libellePuceJour("2026-12-12", "2026-12-05")).toBe("Sam 12");
    expect(libellePuceJour("2027-01-04", "2026-12-05")).toBe("Lun 4");
  });
  it("état d'un créneau", () => {
    expect(libelleEtatCreneau({ etat: "ouvert" })).toBeNull();
    expect(libelleEtatCreneau({ etat: "ferme", motif: "Vendanges" })).toBe("Fermé : Vendanges");
  });
});

describe("l'année d'une date affichée", () => {
  it("s'ajoute quand ce n'est pas la nôtre, sauf pour demain", () => {
    expect(avecAnnee("Jeu. 31 déc.", "2026-12-31", "2026-12-26")).toBe("Jeu. 31 déc.");
    expect(avecAnnee("Mar. 5 janv.", "2027-01-05", "2026-12-26")).toBe("Mar. 5 janv. 2027");
    expect(avecAnnee("Demain", "2027-01-01", "2026-12-31")).toBe("Demain");
  });
});

describe("comme on le dit au téléphone", () => {
  const simple = (s: string) => s.replace(/\u00a0/g, " ");
  const AUJ = "2026-12-29";
  const fuseau = process.env.TZ;
  afterEach(() => { if (fuseau === undefined) delete process.env.TZ; else process.env.TZ = fuseau; });
  it.each([["10:00", "10 h"], ["14:30", "14 h 30"], ["09:05", "9 h 05"]])("%s se dit %s", (heure, dit) => {
    expect(simple(heureParlee(heure))).toBe(dit);
    expect(heureParlee(heure)).not.toContain(" "); // jamais coupée en fin de ligne
  });
  it("le jour et l'heure, avec « demain » et « aujourd'hui »", () => {
    expect(simple(quandParle("2027-01-09", "10:00", AUJ))).toBe("samedi 9 janvier à 10 h");
    expect(simple(quandParle("2026-12-30", "10:00", AUJ))).toBe("demain, mercredi 30 décembre à 10 h");
    expect(simple(quandParle(AUJ, "14:30", AUJ))).toBe("aujourd'hui, mardi 29 décembre à 14 h 30");
  });
  it("en court, « demain » suffit", () => {
    expect(simple(jourParle("2026-12-30", AUJ, { court: true }))).toBe("demain");
    expect(simple(jourParle("2027-01-09", AUJ, { court: true }))).toBe("samedi 9 janvier");
  });
  it("l'année seulement à plus de dix mois", () => {
    expect(simple(jourParle("2027-11-29", AUJ))).toBe("lundi 29 novembre 2027");
    expect(simple(jourParle("2027-09-29", AUJ))).toBe("mercredi 29 septembre");
    expect(simple(jourParle("2025-12-30", AUJ))).toBe("mardi 30 décembre 2025");
  });
  it("les personnes", () => {
    expect([[1, 0], [2, 0], [2, 1], [1, 3]].map(([a, e]) => simple(personnesParlees(a, e)))).toEqual(["1 personne", "2 personnes", "2 adultes et 1 enfant", "1 adulte et 3 enfants"]);
  });
  it("les mêmes mots à New York", () => {
    process.env.TZ = "America/New_York";
    expect(simple(quandParle("2027-01-09", "00:30", AUJ))).toBe("samedi 9 janvier à 0 h 30");
  });
});
