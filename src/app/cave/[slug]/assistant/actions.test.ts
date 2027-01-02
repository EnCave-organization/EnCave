import { beforeEach, describe, expect, it, vi } from "vitest";

const { transcrire, noterQuestion, reserverAppelIA, repondre, creerReservation, exigerAccesAction, SaisieReservationRefusee } = vi.hoisted(() => ({
  transcrire: vi.fn(),
  noterQuestion: vi.fn(),
  reserverAppelIA: vi.fn(),
  repondre: vi.fn(),
  creerReservation: vi.fn(),
  exigerAccesAction: vi.fn(),
  SaisieReservationRefusee: class extends Error {},
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: (...a: unknown[]) => exigerAccesAction(...a) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/connecteurs/openrouter/dictee", () => ({ transcripteurOpenRouter: (...a: unknown[]) => transcrire(...a) }));
vi.mock("@/db/calendrier", () => ({ bloquerCreneau: vi.fn(), SaisieCalendrierRefusee: class extends Error {} }));
vi.mock("@/db/reservations", () => ({ creerReservation: (...a: unknown[]) => creerReservation(...a), SaisieReservationRefusee }));
vi.mock("@/db/demandes", () => ({ noterQuestion: (...a: unknown[]) => noterQuestion(...a) }));
vi.mock("@/db/limites", () => ({ reserverAppelIA: (...a: unknown[]) => reserverAppelIA(...a) }));
vi.mock("./repondre", () => ({ enErreur: (texte: string) => ({ texte, cartes: [], liens: [], erreur: true }), repondre: (...a: unknown[]) => repondre(...a) }));

import { demander, dicter, inscrire } from "./actions";
import type { CarteInscrire } from "./types";

const carte: CarteInscrire = { type: "inscrire", offreId: "o1", offre: "Dégustation", date: "2026-12-12", jour: "Samedi 12 décembre", heure: "10:00", adultes: 13, enfants: 0, nom: "Groupe Bovier", contact: "", langue: "fr", restantes: 12, peutForcer: true, remarques: "", corrige: null };

beforeEach(() => {
  noterQuestion.mockReset().mockResolvedValue(undefined);
  transcrire.mockReset();
  reserverAppelIA.mockReset().mockResolvedValue(true);
  repondre.mockReset().mockResolvedValue({ texte: "Bonjour", cartes: [], liens: [] });
  creerReservation.mockReset().mockResolvedValue({ id: "r1", numero: 1 });
  exigerAccesAction.mockReset().mockResolvedValue({ id: "c1" });
});

describe("8.6 — inscrire depuis l'assistant", () => {
  it("sans geste explicite, ne force jamais", async () => {
    await inscrire("trois-murets", carte);
    expect(creerReservation.mock.calls[0][1]).toMatchObject({ forcer: false, marque: "assistant" });
  });

  it("« Inscrire quand même » force, avec le droit gerer_reservations", async () => {
    const r = await inscrire("trois-murets", carte, true);
    expect(exigerAccesAction).toHaveBeenCalledWith("trois-murets", "gerer_reservations");
    expect(creerReservation.mock.calls[0][1]).toMatchObject({ forcer: "capacite", adultes: 13, nom: "Groupe Bovier" });
    expect(r).toEqual({ id: "r1" });
  });

  it("un rôle sans le droit n'arrive pas jusqu'à la réservation", async () => {
    exigerAccesAction.mockRejectedValue(new Error("refusé"));
    await expect(inscrire("trois-murets", carte, true)).rejects.toThrow();
    expect(creerReservation).not.toHaveBeenCalled();
  });

  it("un refus de la base (créneau passé) revient en message", async () => {
    creerReservation.mockRejectedValue(new SaisieReservationRefusee("Ce créneau est passé."));
    expect(await inscrire("trois-murets", carte, true)).toEqual({ erreur: "Ce créneau est passé." });
  });
});

describe("demander", () => {
  it("transmet la conversation ; une conversation illisible ne bloque pas la question", async () => {
    await demander("trois-murets", [{ de: "moi", texte: "Qui vient samedi ?" }], "Et dimanche ?");
    expect(repondre.mock.calls[0][2]).toEqual([{ de: "moi", texte: "Qui vient samedi ?" }]);
    await demander("trois-murets", [{ de: "systeme", texte: "x" }] as never, "Et dimanche ?");
    expect(repondre.mock.calls[1][2]).toEqual([]);
  });

  it("au-delà de la limite de l'heure, n'appelle plus l'IA", async () => {
    reserverAppelIA.mockResolvedValue(false);
    expect(await demander("trois-murets", [], "Et dimanche ?")).toMatchObject({ erreur: true });
    expect(reserverAppelIA).toHaveBeenCalledWith("assistant", "c1", 100);
    expect(repondre).not.toHaveBeenCalled();
    expect(noterQuestion).not.toHaveBeenCalled();
  });

  it("un message vocal au-delà de la limite n'est pas transcrit", async () => {
    reserverAppelIA.mockResolvedValue(false);
    const fd = new FormData();
    fd.append("audio", new Blob([new Uint8Array(5_000)], { type: "audio/webm" }));
    expect((await dicter("trois-murets", fd)).reponse).toMatchObject({ erreur: true, texte: expect.stringContaining("beaucoup de questions") });
    expect(transcrire).not.toHaveBeenCalled();
    expect(noterQuestion).not.toHaveBeenCalled();
  });

  it("chaque question est comptée une fois, écrite ou dictée ; un message vide ou inaudible ne l'est pas", async () => {
    await demander("trois-murets", [], "Et dimanche ?");
    await demander("trois-murets", [], "  ");
    const vocal = () => {
      const fd = new FormData();
      fd.append("audio", new Blob([new Uint8Array(5_000)], { type: "audio/webm" }));
      return fd;
    };
    transcrire.mockResolvedValueOnce("Qui vient demain ?").mockResolvedValueOnce(" ");
    await dicter("trois-murets", vocal());
    await dicter("trois-murets", vocal());
    expect(noterQuestion.mock.calls).toEqual([["c1", false], ["c1", true]]);
  });
});
