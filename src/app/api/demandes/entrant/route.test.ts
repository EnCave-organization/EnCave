// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { recevoirDemande } from "@/db/demandes";
import { POST } from "./route";

vi.mock("@/db/offres", () => ({ trouverCavePublique: async (slug: string) => (slug === "privee" ? null : { id: "c" }) }));
vi.mock("@/db/demandes", () => ({ recevoirDemande: vi.fn(async () => ({ ignoree: false, id: "d", etat: "brouillon", envoiAuto: false })) }));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ analyseurOpenRouter: vi.fn() }));

beforeEach(() => vi.stubEnv("ENCAVE_SECRET_ENTRANT", "factice"));
afterEach(() => vi.unstubAllEnvs());

const poster = (cave: string) =>
  POST(new Request("https://example.org/api/demandes/entrant", {
    method: "POST", headers: { authorization: "Bearer factice" },
    body: JSON.stringify({ cave, canal: "email", contact: "a@b.ch", texte: "Bonjour" }),
  }));

it("même authentifiée, une demande pour une cave privée est refusée", async () => {
  expect((await poster("privee")).status).toBe(404);
  expect(recevoirDemande).not.toHaveBeenCalled();
});

it("D-152 — un message arrivé par la porte d'entrée est compté comme reçu, pas comme collé", async () => {
  expect((await poster("trois-murets")).status).toBe(200);
  expect(recevoirDemande).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.objectContaining({ source: "recue" }));
});
