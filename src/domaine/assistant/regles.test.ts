import { describe, expect, it } from "vitest";
import { dateDite, lirePhraseSimple, manquePourBloquer, manquePourInscrire, nomDuTexte, offreDuCreneau, offresDuCreneau, signaleUneDate } from "./regles";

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

  it("lit une date écrite en chiffres ou avec le mois (8.6)", () => {
    for (const phrase of ["Combien de places le 18 décembre ?", "places le 18 déc.", "places le 18.12", "places le 18/12", "combien de places le 18 ?", "places le 18 Décembre 2026"]) {
      expect(dateDite(phrase, MARDI), phrase).toBe("2026-12-18");
    }
    expect(dateDite("qui vient le 3 janvier", MARDI)).toBe("2027-01-03");
    expect(dateDite("qui vient le 1er décembre", MARDI)).toBe(MARDI);
    expect(dateDite("le 1", MARDI)).toBe(MARDI);
    expect(dateDite("le 1 ", "2026-12-05")).toBe("2027-01-01");
    expect(dateDite("le 31 février", MARDI)).toBeNull();
    expect(dateDite("Inscris 13 personnes samedi 10h", MARDI)).toBe("2026-12-05");
    expect(lirePhraseSimple("Combien de places le 18 décembre ?", MARDI)).toMatchObject({ intention: "places", date: "2026-12-18" });
  });

  it("repère qu'une date est donnée, comprise ou non", () => {
    expect(signaleUneDate("Combien de places le 18 décembre ?")).toBe(true);
    expect(signaleUneDate("places le 31 février")).toBe(true);
    expect(signaleUneDate("places le 18.12")).toBe(true);
    expect(signaleUneDate("places samedi")).toBe(true);
    expect(signaleUneDate("combien de places ?")).toBe(false);
    expect(signaleUneDate("inscris 13 personnes")).toBe(false);
  });

  it("laisse à l'IA tout ce qui demande une action ou une date qu'on ne sait pas lire", () => {
    expect(lirePhraseSimple("Ajoute 6 personnes samedi 15h, groupe Müller", MARDI)).toBeNull();
    expect(lirePhraseSimple("Bloque mardi 10h", MARDI)).toBeNull();
    expect(lirePhraseSimple("qui vient le 31 février ?", MARDI)).toBeNull();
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

describe("8.6 — plusieurs offres au même créneau : on propose de choisir", () => {
  const creneaux = [
    { offreId: "degustation", offre: "Dégustation", heure: "10:00" },
    { offreId: "apero", offre: "Apéro", heure: "10:00" },
    { offreId: "apero", offre: "Apéro", heure: "10:00" },
    { offreId: "visite", offre: "Visite", heure: "13:00" },
  ];
  it("liste chaque offre une fois", () => {
    expect(offresDuCreneau("10:00", creneaux)).toEqual([
      { offreId: "degustation", offre: "Dégustation" },
      { offreId: "apero", offre: "Apéro" },
    ]);
    expect(offresDuCreneau("13:00", creneaux)).toHaveLength(1);
    expect(offresDuCreneau("18:00", creneaux)).toEqual([]);
    expect(offresDuCreneau(null, creneaux)).toEqual([]);
  });
});

describe("8.6 — le nom dit est repris tel quel", () => {
  it("remplace un nom que l'IA a « corrigé »", () => {
    expect(nomDuTexte("Inscris 13 personnes samedi 10h, groupe Bovier", "Groupe Beauvilliers")).toBe("Groupe Bovier");
    expect(nomDuTexte("Ajoute 4 personnes demain 15h, famille Zufferey", "Famille Zuber")).toBe("Famille Zufferey");
    expect(nomDuTexte("Inscris 2 personnes samedi 10h pour Marie Dupont", "Marie Dubois")).toBe("Marie Dupont");
  });
  it("garde le nom de l'IA quand il est écrit dans la phrase ou que la phrase n'en donne pas", () => {
    expect(nomDuTexte("Ajoute 6 personnes samedi 15h, groupe Müller", "Groupe Müller")).toBe("Groupe Müller");
    expect(nomDuTexte("ajoute 6 personnes samedi 15h, groupe muller", "Groupe Müller")).toBe("Groupe Müller");
    expect(nomDuTexte("Ajoute 6 personnes samedi 15h", "Groupe Müller")).toBe("Groupe Müller");
    expect(nomDuTexte("Ajoute 6 personnes samedi 15h", null)).toBeNull();
  });
});

describe("8.6 — « dispo » est une question de places", () => {
  it("dispo le 18.12", () => {
    expect(lirePhraseSimple("dispo le 18.12", MARDI)).toMatchObject({ intention: "places", date: "2026-12-18" });
  });
});

describe("jours dictés en lettres", () => {
  it("lit « dix-huit décembre », « le premier », garde « sept » comme mois", async () => {
    const { dateEnChiffres, joursEnChiffres } = await import("./regles");
    expect(dateEnChiffres("combien de places le dix-huit décembre", "2026-12-05")).toBe("2026-12-18");
    expect(dateEnChiffres("et le vingt-trois décembre ?", "2026-12-05")).toBe("2026-12-23");
    expect(dateEnChiffres("le premier janvier", "2026-12-05")).toBe("2027-01-01");
    expect(dateEnChiffres("le 18 sept", "2026-12-05")).toBe("2027-09-18");
    expect(joursEnChiffres("huit personnes samedi")).toBe("huit personnes samedi");
  });
});
