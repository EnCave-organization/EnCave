import { afterEach, expect, it, vi } from "vitest";
import { demanderCode } from "@/db/connexion";
import { demanderCodeAction } from "./actions";
import { envoyerCode } from "./envoi";

vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ set: vi.fn() }) }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(u); } }));
vi.mock("@/db/connexion", () => ({ demanderCode: vi.fn(), confirmerEnvoiCode: vi.fn() }));
vi.mock("./envoi", () => ({ envoyerCode: vi.fn(async () => "envoye") }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it.each([[true, 0], [false, 1]])("adresse d'essai, cave de démonstration %s : %i code envoyé en réel", async (demonstration, appels) => {
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.mocked(demanderCode).mockResolvedValue({ etat: "envoye", id: "1", code: "123456", acces: [{ demonstration }] } as never);
  const fd = new FormData();
  fd.set("email", "claire@trois-murets.example");
  await expect(demanderCodeAction(fd)).rejects.toThrow("etape=code");
  expect(envoyerCode).toHaveBeenCalledTimes(appels);
});
