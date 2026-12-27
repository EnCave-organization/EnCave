import { afterEach, expect, it, vi } from "vitest";
import { demanderCode } from "@/db/connexion";
import { demanderCodeAction } from "./actions";
import { envoyerCode } from "./envoi";

vi.mock("next/headers", () => ({ headers: async () => new Headers(), cookies: async () => ({ set: vi.fn() }) }));
vi.mock("next/navigation", () => ({ redirect: (u: string) => { throw new Error(u); } }));
vi.mock("@/db/connexion", () => ({ demanderCode: vi.fn(), confirmerEnvoiCode: vi.fn() }));
vi.mock("./envoi", () => ({ envoyerCode: vi.fn(async () => "envoye") }));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

async function demander() {
  const fd = new FormData();
  fd.set("email", "claire@trois-murets.example");
  return demanderCodeAction(fd);
}

it("cave de démonstration : le code s'affiche, aucun e-mail ne part, même en réel", async () => {
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.mocked(demanderCode).mockResolvedValue({ etat: "envoye", id: "1", code: "123456", acces: [{ demonstration: true }] } as never);
  await expect(demander()).rejects.toThrow("etape=code");
  expect(envoyerCode).not.toHaveBeenCalled();
});

it("adresse d'essai sans boîte : l'écran la dit non valable, aucun e-mail ne part", async () => {
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.mocked(demanderCode).mockResolvedValue({ etat: "sans_boite" });
  await expect(demander()).rejects.toThrow("/connexion?erreur=email");
  expect(envoyerCode).not.toHaveBeenCalled();
});
