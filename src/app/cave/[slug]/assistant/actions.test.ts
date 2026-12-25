import { beforeEach, describe, expect, it, vi } from "vitest";

const { creerReservation, exigerAccesAction, SaisieReservationRefusee } = vi.hoisted(() => ({
  creerReservation: vi.fn(),
  exigerAccesAction: vi.fn(),
  SaisieReservationRefusee: class extends Error {},
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: (...a: unknown[]) => exigerAccesAction(...a) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/connecteurs/openrouter/dictee", () => ({ transcripteurOpenRouter: vi.fn() }));
vi.mock("@/db/calendrier", () => ({ bloquerCreneau: vi.fn(), SaisieCalendrierRefusee: class extends Error {} }));
vi.mock("@/db/reservations", () => ({ creerReservation: (...a: unknown[]) => creerReservation(...a), SaisieReservationRefusee }));
vi.mock("./repondre", () => ({ preparerInscription: vi.fn(), repondre: vi.fn() }));

import { inscrire } from "./actions";
import type { CarteInscrire } from "./types";

const carte: CarteInscrire = { offreId: "o1", offre: "Dégustation", date: "2026-12-12", jour: "Samedi 12 décembre", heure: "10:00", adultes: 13, enfants: 0, nom: "Groupe Bovier", contact: "", langue: "fr", restantes: 12, peutForcer: true, remarques: "" };

beforeEach(() => {
  creerReservation.mockReset().mockResolvedValue({ id: "r1", numero: 1 });
  exigerAccesAction.mockReset().mockResolvedValue({ id: "c1" });
});

describe("8.6 — inscrire depuis l'assistant", () => {
  it("sans geste explicite, ne force jamais", async () => {
    await inscrire("trois-murets", carte);
    expect(creerReservation.mock.calls[0][1]).toMatchObject({ forcer: false });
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
