import { afterEach, beforeEach, expect, it, vi } from "vitest";

const capture = vi.fn();
const charge = vi.fn();
vi.mock("./sentry-navigateur", () => {
  charge();
  return { client: { captureException: capture }, portee: (e: unknown) => e };
});

beforeEach(() => {
  vi.resetModules();
  capture.mockReset();
  charge.mockReset();
});
afterEach(() => vi.unstubAllEnvs());

const signaler = async (e: unknown) => (await import("./navigateur")).signaler(e);

it("sans clé : Sentry ne se charge pas et rien ne part", async () => {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", undefined);
  await signaler(new Error("panne"));
  expect(charge).not.toHaveBeenCalled();
});

it("avec la clé : l'erreur part une fois ; une erreur du serveur ou du réseau, jamais d'ici", async () => {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://cle@o1.ingest.de.sentry.io/1");
  await signaler(Object.assign(new Error("serveur"), { digest: "123" }));
  await signaler(new TypeError("Failed to fetch"));
  expect(capture).not.toHaveBeenCalled();
  await signaler(new Error("panne"));
  await signaler(new Error("panne"));
  expect(capture).toHaveBeenCalledTimes(1);
  expect(capture.mock.calls[0][2]).toMatchObject({ ecran: "/", origine: "navigateur" });
});

it("un envoi qui casse ne casse pas l'écran", async () => {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://cle@o1.ingest.de.sentry.io/1");
  capture.mockImplementation(() => { throw new Error("boum"); });
  await expect(signaler(new Error("panne"))).resolves.toBeUndefined();
});

it("l'erreur du navigateur part sans son message dans la pile", async () => {
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://cle@o1.ingest.de.sentry.io/1");
  await signaler(new TypeError("avocat Marie (/node_modules/favre:1:2)"));
  expect(capture).toHaveBeenCalledOnce();
  expect((capture.mock.calls[0][0] as Error).stack).not.toContain("favre");
});
