import { afterEach, expect, it, vi } from "vitest";
import { peutPrevenir } from "./envoi";

const cave = { validation: "validee", demonstration: false };
const regler = (mode: string) => {
  vi.stubEnv("EMAILS_MODE", mode);
  vi.stubEnv("BREVO_API_KEY", "factice");
  vi.stubEnv("EMAILS_EXPEDITEUR", "reservations@example.com");
  vi.stubEnv("EMAILS_ADRESSES_TEST", "test@example.com");
};
afterEach(() => vi.unstubAllEnvs());

it.each(["test", "reel"])("mode %s : l'écran propose de prévenir le visiteur, donc aussi le mot à l'annulation", (mode) => {
  regler(mode);
  expect(peutPrevenir(cave, "client@example.com")).toBe(true);
  expect(peutPrevenir(cave, null)).toBe(false);
  expect(peutPrevenir({ ...cave, validation: "en_attente" }, "client@example.com")).toBe(false);
});

it("mode test en production : seul un visiteur de test reçoit son message, l'écran ne promet rien aux autres", () => {
  regler("test");
  vi.stubEnv("ENCAVE_ENV", "production");
  expect(peutPrevenir(cave, "client@example.com")).toBe(false);
  expect(peutPrevenir(cave, "Test@example.com")).toBe(true);
});

it("mode essai : rien ne part, l'écran ne le promet pas", () => {
  regler("essai");
  expect(peutPrevenir(cave, "client@example.com")).toBe(false);
});
