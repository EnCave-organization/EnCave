import { expect, it, vi } from "vitest";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { envoyerCode } from "./envoi";

vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn() }));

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
  } finally {
    vi.unstubAllEnvs();
  }
});
