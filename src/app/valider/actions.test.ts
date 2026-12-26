import { beforeEach, expect, it, vi } from "vitest";

const e = vi.hoisted(() => ({ email: null as string | null }));
vi.mock("@/app/acces", () => ({ emailConnecte: async () => e.email }));
vi.mock("@/db/client", () => ({ base: () => "base" }));
vi.mock("@/db/connexion", () => ({ fermerSession: vi.fn() }));
vi.mock("@/db/validation", () => ({ deciderInscription: vi.fn(async () => true) }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(`vers ${u}`); } }));

import { deciderInscription } from "@/db/validation";
import { annulerValidation, validerCave } from "./actions";

beforeEach(() => {
  vi.stubEnv("ENCAVE_EMAIL_ALERTES", "alertes@encave.ch");
  vi.mocked(deciderInscription).mockClear();
});

it.each([["valider", validerCave], ["annuler", annulerValidation]])("%s : sans session ou avec une autre adresse, rien ne change", async (_, action) => {
  e.email = null;
  await expect(action("mazot")).rejects.toThrow("vers /connexion?suite=%2Fvalider");
  e.email = "proprietaire@mazot.ch";
  await expect(action("mazot")).rejects.toThrow("réservée à EnCave");
  expect(deciderInscription).not.toHaveBeenCalled();
});

it("la boîte des alertes valide puis annule, et le journal reçoit son adresse", async () => {
  e.email = "alertes@encave.ch";
  await expect(validerCave("mazot")).rejects.toThrow("vers /valider?fait=validee&plus=mazot");
  await expect(annulerValidation("mazot")).rejects.toThrow("vers /valider?fait=en_attente&plus=mazot");
  expect(vi.mocked(deciderInscription).mock.calls.map((c) => [c[0], c[1], c[4]])).toEqual([
    ["mazot", "validee", "alertes@encave.ch"],
    ["mazot", "en_attente", "alertes@encave.ch"],
  ]);
});
