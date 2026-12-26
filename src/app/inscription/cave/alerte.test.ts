import { afterEach, expect, it, vi } from "vitest";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { alerterInscription } from "./alerte";

vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn() }));
afterEach(() => vi.unstubAllEnvs());

it("l'alerte part chez EnCave avec l'adresse confirmée et le résultat du contrôle", async () => {
  vi.stubEnv("ENCAVE_EMAIL_ALERTES", "alertes@encave.example");
  vi.stubEnv("ENCAVE_ADRESSE", "https://encave.example/");
  vi.stubEnv("EMAILS_MODE", "reel");
  vi.stubEnv("EMAILS_EXPEDITEUR", "bureau@encave.example");
  vi.stubEnv("BREVO_API_KEY", "factice");
  await alerterInscription("Cave <A>", "a", "a@autre.ch", "https://cave.ch", false, "Cave A", "Fiche déjà refusée le 24.12.2026");
  const [message] = vi.mocked(envoyerEmail).mock.calls[0];
  expect(message.a.email).toBe("alertes@encave.example");
  expect(message.texte).toContain("Cave <A>");
  expect(message.texte).toContain("a@autre.ch");
  expect(message.texte).toContain("Domaine concordant : non");
  expect(message.texte).toContain("Fiche déjà refusée le 24.12.2026");
  expect(message.html).toContain("&lt;A&gt;");
  expect(message.texte).toContain("https://encave.example/valider\nConnecte-toi avec alertes@encave.example.");
  expect(message.html).toContain('<a href="https://encave.example/valider">');
  await alerterInscription("Cave A", "a", "a@cave.ch", "https://cave.ch", true, "Cave A");
  expect(vi.mocked(envoyerEmail).mock.calls[1][0].html).not.toContain("/valider");
});
