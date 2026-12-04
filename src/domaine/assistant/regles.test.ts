import { describe, expect, it } from "vitest";
import { dateDite, lirePhraseSimple, manquePourBloquer, manquePourInscrire, offreDuCreneau } from "./regles";

// Mardi 1er décembre 2026.
const MARDI = "2026-12-01";

describe("E6.8 — les questions simples, sans IA", () => {
  it("lit la date dite", () => {
    expect(dateDite("qui vient demain ?", MARDI)).toBe("2026-12-02");
    expect(dateDite("et après-demain", MARDI)).toBe("2026-12-03");
    expect(dateDite("Combien de places samedi ?", MARDI)).toBe("2026-12-05");
    expect(dateDite("qui vient mardi", MARDI)).toBe(MARDI);
    expect(dateDite("lundi", MARDI)).toBe("2026-12-07");
    expect(dateDite("aujourd'hui", MARDI)).toBe(MARDI);
    expect(dateDite("bientôt", MARDI)).toBeNull();
  });

  it("qui vient, combien de places", () => {
    expect(lirePhraseSimple("Qui vient demain ?", MARDI)).toMatchObject({ intention: "qui_vient", date: "2026-12-02" });
    expect(lirePhraseSimple("Combien de places samedi ?", MARDI)).toMatchObject({ intention: "places", date: "2026-12-05" });
    expect(lirePhraseSimple("qui vient ?", MARDI)).toMatchObject({ intention: "qui_vient", date: MARDI });
  });

  it("laisse à l'IA tout ce qui demande une action ou une date en chiffres", () => {
    expect(lirePhraseSimple("Ajoute 6 personnes samedi 15h, groupe Müller", MARDI)).toBeNull();
    expect(lirePhraseSimple("Bloque mardi 10h", MARDI)).toBeNull();
    expect(lirePhraseSimple("qui vient le 12 ?", MARDI)).toBeNull();
    expect(lirePhraseSimple("il fait beau", MARDI)).toBeNull();
  });

  it("demande ce qui manque au lieu de deviner", () => {
    const base = { intention: "inscrire" as const, date: "2026-12-05", heure: "15:00", offreId: "x", adultes: 6, enfants: 0, nom: "Groupe Müller", contact: null, langue: null, remarques: "" };
    expect(manquePourInscrire(base)).toBeNull();
    expect(manquePourInscrire({ ...base, heure: null })).toBe("À quelle heure ?");
    expect(manquePourInscrire({ ...base, nom: " " })).toBe("À quel nom ?");
    expect(manquePourInscrire({ ...base, adultes: null, enfants: null })).toBe("Pour combien de personnes ?");
    expect(manquePourBloquer({ ...base, date: null })).toBe("Quel jour faut-il bloquer ?");
  });
});

describe("E6.8 — l'offre se déduit du créneau quand la phrase ne la nomme pas", () => {
  const creneaux = [
    { offreId: "degustation", heure: "10:00" },
    { offreId: "degustation", heure: "15:00" },
    { offreId: "visite", heure: "13:00" },
    { offreId: "apero", heure: "10:00" },
  ];
  it("une seule offre à cette heure : c'est elle", () => {
    expect(offreDuCreneau("15:00", creneaux)).toBe("degustation");
    expect(offreDuCreneau("13:00", creneaux)).toBe("visite");
  });
  it("plusieurs offres, aucune, ou pas d'heure : l'assistant demande", () => {
    expect(offreDuCreneau("10:00", creneaux)).toBeNull();
    expect(offreDuCreneau("18:00", creneaux)).toBeNull();
    expect(offreDuCreneau(null, creneaux)).toBeNull();
  });
});
