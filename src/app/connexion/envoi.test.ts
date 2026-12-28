import { afterEach, expect, it, vi } from "vitest";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { envoyerCode } from "./envoi";

vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

it.each([
  ["essai", "retenu", null],
  ["test", "test", "essai@encave.example"],
  ["reel", "envoye", "contact@provins.ch"],
])("code en mode %s : seul un envoi réel prouve l’adresse", async (mode, resultat, adresse) => {
  vi.stubEnv("EMAILS_MODE", mode);
  vi.stubEnv("EMAILS_ADRESSES_TEST", "essai@encave.example");
  vi.stubEnv("BREVO_API_KEY", "factice");
  vi.stubEnv("EMAILS_EXPEDITEUR", "code@encave.example");
  expect(await envoyerCode("contact@provins.ch", "123456")).toBe(resultat);
  if (adresse) expect(vi.mocked(envoyerEmail).mock.calls[0][0].a.email).toBe(adresse);
  else expect(envoyerEmail).not.toHaveBeenCalled();
});

it("le code figure uniquement dans le corps", async () => {
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.stubEnv("EMAILS_EXPEDITEUR", "test@example.org");
  vi.stubEnv("BREVO_API_KEY", "factice");
  try {
    await envoyerCode("visite@example.org", "123456");
    const [message] = vi.mocked(envoyerEmail).mock.calls[0];
    expect(message.sujet).toBe("Ton code de connexion EnCave");
    expect(message.texte).toContain("123 456");
    expect(message.html).toContain("123 456");
    // Le logo, avec le nom en clair pour une boîte qui bloque les images.
    expect(message.html).toMatch(/<img src="http[^"]+\/courriel\/encave\.png" alt="EnCave"/);
  } finally {
    vi.unstubAllEnvs();
  }
});
