import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { prevenirCaveValidee } from "./courriel";

vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn() }));
beforeEach(() => {
  vi.mocked(envoyerEmail).mockReset();
  vi.stubEnv("ENCAVE_ADRESSE", "https://encave.example/");
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.stubEnv("EMAILS_EXPEDITEUR", "bureau@encave.example");
  vi.stubEnv("BREVO_API_KEY", "factice");
});
afterEach(() => vi.unstubAllEnvs());

it("la cave apprend qu'elle est validée, avec sa page et son agenda", async () => {
  expect(await prevenirCaveValidee("mazot", "Cave <Mazot>", "marie@mazot.ch")).toBe(true);
  const [m] = vi.mocked(envoyerEmail).mock.calls[0];
  expect(m.a.email).toBe("marie@mazot.ch");
  expect(m.sujet).toBe("Ta cave est validée · Cave <Mazot>");
  expect(m.texte).toContain("https://encave.example/r/mazot");
  expect(m.texte).toContain("https://encave.example/cave/mazot/aujourdhui");
  expect(m.html).toContain("Cave &lt;Mazot&gt;");
  expect(m.html).not.toContain("<Mazot>");
});

it("rien ne part en mode essai ou sans adresse, et une panne d'envoi ne casse pas la validation", async () => {
  const erreur = vi.spyOn(console, "error").mockImplementation(() => undefined);
  expect(await prevenirCaveValidee("mazot", "Mazot", null)).toBe(false);
  vi.stubEnv("EMAILS_MODE", "essai");
  expect(await prevenirCaveValidee("mazot", "Mazot", "marie@mazot.ch")).toBe(false);
  expect(envoyerEmail).not.toHaveBeenCalled();
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.mocked(envoyerEmail).mockRejectedValue(new Error("panne"));
  expect(await prevenirCaveValidee("mazot", "Mazot", "marie@mazot.ch")).toBe(false);
  expect(erreur).toHaveBeenCalledTimes(3);
  erreur.mockRestore();
});
