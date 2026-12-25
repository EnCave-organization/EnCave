import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Intention } from "@/domaine/assistant/intention";

// La base et l'IA sont simulées : on teste le chemin complet d'une phrase, de `repondre` à la réponse.
const placesDuJour = vi.fn();
const quiVient = vi.fn();
const interpreteur = vi.fn();
vi.mock("@/db/demandes", () => ({
  placesDuJour: (...a: unknown[]) => placesDuJour(...a),
  quiVient: (...a: unknown[]) => quiVient(...a),
  jourPourIA: (d: string) => d,
  offresPourAssistant: async () => [{ id: "o-deg", titre: "Dégustation" }],
}));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ interpreteurOpenRouter: (...a: unknown[]) => interpreteur(...a) }));

import { preparerInscription, repondre } from "./repondre";

// Samedi 5 décembre 2026, midi (heure suisse).
const MAINTENANT = new Date("2026-12-05T11:00:00Z");
const cave = { id: "c1" } as never;

const fiche = (m: Partial<Intention> = {}): Intention => ({ intention: "inconnu", date: null, heure: null, offreId: null, adultes: null, enfants: null, nom: null, contact: null, langue: null, remarques: "", ...m });

beforeEach(() => {
  placesDuJour.mockReset().mockResolvedValue({ places: [], ferme: false });
  quiVient.mockReset().mockResolvedValue([]);
  interpreteur.mockReset();
});

const jourDemande = () => placesDuJour.mock.calls.at(-1)![1];

describe("8.6 — la date écrite dans la phrase gagne, quoi que réponde l'IA", () => {
  it.each([
    ["Combien de places le 18 décembre", "2026-12-18"],
    ["Combien de places le 18 décembre ?", "2026-12-18"],
    ["places le 18 décembre", "2026-12-18"],
    ["dispo le 18.12", "2026-12-18"],
    ["et le 18 ?", "2026-12-18"],
  ])("« %s » lit le %s, même si l'IA répond « aujourd'hui » ou rien", async (phrase, attendu) => {
    for (const dateIA of ["2026-12-05", null]) {
      interpreteur.mockResolvedValue(fiche({ intention: "places", date: dateIA }));
      const r = await repondre(cave, "proprietaire", phrase, MAINTENANT);
      expect(jourDemande()).toBe(attendu);
      expect(r).toMatchObject({ type: "liste" });
      expect((r as { titre: string }).titre).toContain("18 décembre");
      expect((r as { titre: string }).titre).not.toContain("5 décembre");
    }
  });

  it("une phrase sans aucune date lit aujourd'hui", async () => {
    await repondre(cave, "proprietaire", "Combien de places ?", MAINTENANT);
    expect(jourDemande()).toBe("2026-12-05");
  });

  it("une date écrite mais impossible ne retombe jamais sur aujourd'hui", async () => {
    interpreteur.mockResolvedValue(fiche({ intention: "places", date: "2026-12-05" }));
    const r = await repondre(cave, "proprietaire", "Combien de places le 31 février ?", MAINTENANT);
    expect(r).toMatchObject({ type: "texte" });
    expect(placesDuJour).not.toHaveBeenCalled();
  });
});

describe("8.6 — le nom dit est repris tel quel", () => {
  const creneaux = [{ offreId: "o-deg", offre: "Dégustation", heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert" }];

  it("« groupe Bovier » ne devient pas « Groupe Beauvilliers »", async () => {
    placesDuJour.mockResolvedValue({ places: creneaux });
    interpreteur.mockResolvedValue(fiche({ intention: "inscrire", date: "2026-12-12", heure: "10:00", adultes: 13, enfants: 0, nom: "Groupe Beauvilliers" }));
    const r = await repondre(cave, "proprietaire", "Inscris 13 personnes samedi 10h, groupe Bovier", MAINTENANT);
    expect(r).toMatchObject({ type: "inscrire", carte: { nom: "Groupe Bovier" } });
  });

  it("un nom déjà fidèle au texte reste intact", async () => {
    placesDuJour.mockResolvedValue({ places: creneaux });
    interpreteur.mockResolvedValue(fiche({ intention: "inscrire", date: "2026-12-12", heure: "10:00", adultes: 6, enfants: 0, nom: "Groupe Müller" }));
    const r = await repondre(cave, "proprietaire", "Ajoute 6 personnes samedi 10h, groupe Müller", MAINTENANT);
    expect(r).toMatchObject({ type: "inscrire", carte: { nom: "Groupe Müller" } });
  });
});

describe("8.6 — forcer une inscription au-delà de la capacité", () => {
  const creneau = (restantes: number) => [{ offreId: "o-deg", offre: "Dégustation", heure: "10:00", restantes, capacite: 12, etat: "ouvert" }];
  const demande = (adultes: number) => fiche({ intention: "inscrire", date: "2026-12-12", heure: "10:00", offreId: "o-deg", adultes, enfants: 0, nom: "Groupe Bovier" });

  it("13 sur 12 places : la carte dit combien il manque et propose de forcer", async () => {
    placesDuJour.mockResolvedValue({ places: creneau(12) });
    const r = await preparerInscription(cave, demande(13), "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "inscrire", carte: { restantes: 12, peutForcer: true } });
    expect((r as { texte: string }).texte).toContain("12 places");
    expect((r as { texte: string }).texte).not.toContain("refusée");
  });

  it("assez de places : rien à forcer", async () => {
    placesDuJour.mockResolvedValue({ places: creneau(12) });
    const r = await preparerInscription(cave, demande(12), "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "inscrire", carte: { peutForcer: false } });
  });

  it.each(["ferme", "bloque", "externe", "occupe"])("%s : expliquer l'indisponibilité sans carte d'inscription", async (etat) => {
    placesDuJour.mockResolvedValue({ places: [{ ...creneau(0)[0], etat }] });
    const r = await preparerInscription(cave, demande(2), "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "texte", texte: expect.stringMatching(etat === "ferme" ? /fermé/ : /bloqué|agenda|incompatible/i) });
  });

  it("jour fermé sans offre précisée : ne propose aucun choix", async () => {
    placesDuJour.mockResolvedValue({ places: ["a", "b"].map(offreId => ({ ...creneau(0)[0], offreId, etat: "ferme" })) });
    const r = await preparerInscription(cave, { ...demande(2), offreId: null }, "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "texte", texte: expect.stringMatching(/fermé/) });
  });

  it("la cave est fermée même si aucun horaire n'est prévu ce jour-là", async () => {
    placesDuJour.mockResolvedValue({ ferme: true, places: [] });
    const r = await preparerInscription(cave, demande(2), "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "texte", texte: expect.stringMatching(/fermée samedi 12 décembre/) });
  });

  it("un créneau ouvert mais complet peut être forcé par la cave", async () => {
    placesDuJour.mockResolvedValue({ places: [{ ...creneau(0)[0], etat: "complet" }] });
    const r = await preparerInscription(cave, demande(2), "2026-12-12", MAINTENANT);
    expect(r).toMatchObject({ type: "inscrire", texte: "Ce créneau est complet.", carte: { peutForcer: true } });
  });
});
