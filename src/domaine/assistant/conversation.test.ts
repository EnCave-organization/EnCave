import { describe, expect, it } from "vitest";
import { contactConnu, consignesConversation, exemplesPour, enBlocs, enMessages, nettoyerReponse, nomConnu, OUTILS, outilsPour } from "./conversation";

describe("la mémoire de la conversation", () => {
  it("garde les tours, et range ce qu'est devenue une fiche dans le message suivant de la cave", () => {
    expect(
      enMessages(
        [
          { de: "assistant", texte: "Bonjour" },
          { de: "moi", texte: "6 personnes samedi, Müller" },
          { de: "assistant", texte: "La fiche est prête." },
          { de: "note", texte: "fiche écartée" },
        ],
        "Plutôt à 16 h",
      ),
    ).toEqual([
      { role: "user", content: "6 personnes samedi, Müller" },
      { role: "assistant", content: "La fiche est prête." },
      { role: "user", content: "[Note d'EnCave : fiche écartée]\nPlutôt à 16 h" },
    ]);
  });

  it("une longue conversation garde la fin", () => {
    const h = Array.from({ length: 80 }, (_, i) => ({ de: i % 2 ? ("assistant" as const) : ("moi" as const), texte: `n${i}` }));
    const m = enMessages(h, "fin");
    expect(m.length).toBe(31);
    expect(m.at(-1)!.content).toBe("fin");
    expect(m[0].content).toBe("n50");
  });
});

describe("les consignes", () => {
  it("donnent le jour de la semaine de chaque date, au passage de l'année aussi", () => {
    const c = consignesConversation({ cave: "Trois Murets", prenom: "Claire", role: "bureau", aujourdhui: "2026-12-25", heure: "15:44", horizonJours: 180, offres: [] });
    expect(c).toContain("vendredi 2026-12-25, 15:44");
    expect(c).toContain("samedi 2027-01-02");
  });

  it("après une panne, deux messages de la cave de suite n'en font qu'un", () => {
    expect(enMessages([{ de: "moi", texte: "Qui vient ?" }], "Qui vient ?")).toEqual([{ role: "user", content: "Qui vient ?\nQui vient ?" }]);
  });

  it("les exemples suivent le rôle", () => {
    expect(exemplesPour("accueil")).toHaveLength(2);
    expect(exemplesPour("proprietaire")).toHaveLength(4);
  });

  it("l'accueil n'a pas de fiches : les consignes n'en promettent pas", () => {
    const pour = (role: "accueil" | "bureau") => consignesConversation({ cave: "Trois Murets", prenom: "Léa", role, aujourdhui: "2026-12-25", heure: "15:44", horizonJours: 180, offres: [] });
    expect(pour("accueil")).toContain("sans parler de fiche");
    expect(pour("accueil")).not.toContain("tu prépares une fiche");
    expect(pour("bureau")).toContain("tu prépares une fiche");
  });
});

describe("les outils", () => {
  const noms = (r: Parameters<typeof outilsPour>[0]) => outilsPour(r).map((o) => o.function.name);

  it("l'accueil lit le jour, sans l'argent, les coordonnées, les demandes ni les fiches à valider", () => {
    expect(noms("accueil")).toEqual(["chercher_reservations", "chercher_places", "lire_offres", "montrer_lien"]);
    expect(noms("proprietaire")).toEqual(Object.keys(OUTILS));
  });

  it("une date et un jour de la semaine qui ne vont pas ensemble sont refusés", () => {
    const x = { offre_id: "o", date: "2027-01-02", heure: "10:00" };
    expect(OUTILS.preparer_blocage.schema.safeParse({ ...x, jour: "samedi" }).success).toBe(true);
    expect(OUTILS.preparer_blocage.schema.safeParse({ ...x, jour: "dimanche" }).error?.issues[0].message).toContain("est un samedi");
    expect(OUTILS.preparer_blocage.schema.safeParse({ ...x, date: "2027-02-31", jour: "samedi" }).success).toBe(false);
  });
});

it("un nom de fiche doit avoir été dit ou lu", () => {
  expect(nomConnu("Groupe Bovier", ["13 personnes, groupe bovier"])).toBe(true);
  expect(nomConnu("Groupe Beauvilliers", ["13 personnes, groupe Bovier"])).toBe(false);
  expect(nomConnu("Müller", ["famille Muller"])).toBe(true);
});

it("le texte s'affiche en paragraphes et en listes, sans signes de mise en forme", () => {
  const t = nettoyerReponse("## Samedi\n**Deux** groupes :\n* 10 h, Rey\n* 15 h, Müller\n\n\n\nÇa va ?");
  expect(enBlocs(t)).toEqual([
    { type: "texte", texte: "Samedi" },
    { type: "texte", texte: "Deux groupes :" },
    { type: "liste", lignes: ["10 h, Rey", "15 h, Müller"] },
    { type: "texte", texte: "Ça va ?" },
  ]);
});

it("un contact écrit autrement ou dicté reste reconnu ; un contact inventé non", () => {
  expect(contactConnu("+41 79 123 45 67", ["Rey, 079 123 45 67"])).toBe(true);
  expect(contactConnu("jean.rey@example.com", ["mail Jean point Rey arobase example point com"])).toBe(true);
  expect(contactConnu("hans@le-point.example.at", ["Hans, hans@le-point.example.at"])).toBe(true);
  expect(contactConnu("jean.rey@example.com", ["Jean Rey, 2 personnes"])).toBe(false);
  expect(contactConnu("079 123 45 68", ["Rey, 079 123 45 67"])).toBe(false);
});
