// @vitest-environment node
import { expect, it, vi } from "vitest";
import { recevoirDemande } from "@/db/demandes";
import { POST } from "./route";

vi.mock("@/db/offres", () => ({ trouverCavePublique: async () => null }));
vi.mock("@/db/demandes", () => ({ recevoirDemande: vi.fn() }));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ analyseurOpenRouter: vi.fn() }));

it("même authentifiée, une demande pour une cave privée est refusée", async () => {
  vi.stubEnv("ENCAVE_SECRET_ENTRANT", "factice");
  try {
    const req = new Request("https://example.org/api/demandes/entrant", {
      method: "POST", headers: { authorization: "Bearer factice" },
      body: JSON.stringify({ cave: "privee", canal: "email", contact: "a@b.ch", texte: "Bonjour" }),
    });
    expect((await POST(req)).status).toBe(404);
    expect(recevoirDemande).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});
