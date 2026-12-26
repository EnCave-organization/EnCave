import { describe, expect, it } from "vitest";
import { avecAnnee, libellePlage, libelleEtatCreneau, libelleJour, libelleJourRelatif, libellePuceJour, libelleMois, libelleSemaine } from "./format";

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
