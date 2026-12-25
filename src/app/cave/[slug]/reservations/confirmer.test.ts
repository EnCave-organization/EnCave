// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { confirmer } from "./actions";

let validation = "validee";
let email: string | null = "anna@example.com";
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/server", () => ({ after: () => undefined }));
vi.mock("next/navigation", () => ({ redirect: (adresse: string) => { throw new Error(adresse); } }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: () => ({ id: "c", slug: "cave", validation }), sessionCourante: () => ({}) }));
vi.mock("@/db/reservations", async (importer) => ({ ...await importer<object>(), confirmerDemande: async () => email }));

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["reel", "validee", "anna@example.com", "confirmee"],
  ["test", "validee", "anna@example.com", "confirmee"],
  ["essai", "validee", "anna@example.com", "confirmee-sans-message"],
  ["reel", "en_attente", "anna@example.com", "confirmee-sans-message"],
  ["reel", "validee", null, "confirmee-sans-message"],
])("V9 — confirmer (mode %s, cave %s, e-mail %s) : « %s »", async (mode, etat, adresse, fait) => {
  for (const [cle, v] of Object.entries({ EMAILS_MODE: mode, BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test", EMAILS_ADRESSES_TEST: "anna@example.com" })) vi.stubEnv(cle, v);
  validation = etat;
  email = adresse;
  const { message } = await confirmer("cave", "1", new FormData()).catch((e: Error) => e) as Error;
  expect(new URL(message, "https://x.test").searchParams.get("fait")).toBe(fait);
});
