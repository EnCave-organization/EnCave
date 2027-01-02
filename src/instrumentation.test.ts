import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SESSION_FINIE } from "@/domaine/connexion/choix";

const envoyer = vi.fn<(...a: unknown[]) => Promise<void>>(async () => {});
vi.mock("@/lib/erreurs/serveur", () => ({ envoyer }));
const VERCEL = Symbol.for("@vercel/request-context");
const global = globalThis as unknown as Record<symbol, unknown>;

beforeEach(() => {
  vi.resetModules();
  envoyer.mockClear();
  vi.stubEnv("NEXT_RUNTIME", "nodejs");
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", " https://cle@o1.ingest.de.sentry.io/1\n");
});
afterEach(() => {
  vi.unstubAllEnvs();
  delete global[VERCEL];
});

async function planter(erreur: unknown, path = "/v/x/Jkf8Q2?email=marie@example.com") {
  const { onRequestError } = await import("./instrumentation");
  await onRequestError(erreur, { path, method: "GET", headers: { cookie: "secret" } }, { routerKind: "App Router", routePath: "/v/[slug]/[jeton]", routeType: "render", renderSource: "react-server-components", revalidateReason: undefined });
}

it("l'écran part sans son jeton ni ses paramètres, et Vercel attend l'envoi", async () => {
  const waitUntil = vi.fn();
  global[VERCEL] = { get: () => ({ waitUntil }) };
  const e = new Error("panne");
  await planter(e);
  expect(envoyer.mock.calls).toEqual([[e, "/v/x/[…]", "serveur, render"]]);
  expect(waitUntil).toHaveBeenCalledWith(expect.any(Promise));
});

it("sans clé, ou pour une session finie : rien ne part", async () => {
  await planter(Object.assign(new Error("Session finie"), { digest: SESSION_FINIE }));
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", undefined);
  await planter(new Error("panne"));
  expect(envoyer).not.toHaveBeenCalled();
});

it("la clé collée avec un espace sert quand même", async () => {
  expect((await import("@/lib/erreurs/evenement")).REGLAGES.dsn).toBe("https://cle@o1.ingest.de.sentry.io/1");
});

it("un envoi qui casse ne casse pas la page", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  envoyer.mockRejectedValueOnce(new Error("boum"));
  await expect(planter(new Error("panne"))).resolves.toBeUndefined();
});
