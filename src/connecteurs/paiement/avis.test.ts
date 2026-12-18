// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { avisVerifie, installerWebhook, stripe, EVENEMENTS } from "./stripe";
import { installerAvis } from "./installer";

/**
 * Relecture de la PR #76 : les avis de Stripe (webhook) et leur installation au build, testés sans réseau.
 * Le client Stripe est réel (signature calculée par la bibliothèque) ; ses appels réseau sont remplacés.
 */
const ENV = { STRIPE_SECRET_KEY: "sk_test_avis" };
vi.stubEnv("STRIPE_SECRET_KEY", ENV.STRIPE_SECRET_KEY);
afterEach(() => vi.restoreAllMocks());

const evt = { id: "evt_1", object: "event", type: "account.updated", account: "acct_cave", data: { object: { id: "acct_cave" } } };

describe("Les avis de Stripe ne sont crus que vérifiés", () => {
  it("avec le secret de signature : une signature juste passe, une fausse est refusée", async () => {
    const secret = "whsec_test";
    const corps = JSON.stringify(evt);
    const signature = stripe().webhooks.generateTestHeaderString({ payload: corps, secret });
    await expect(avisVerifie(corps, signature, { STRIPE_WEBHOOK_SECRET: secret })).resolves.toMatchObject({ id: "evt_1", account: "acct_cave" });
    await expect(avisVerifie(corps, "t=1,v1=faux", { STRIPE_WEBHOOK_SECRET: secret })).rejects.toThrow();
    await expect(avisVerifie(corps.replace("acct_cave", "acct_pirate"), signature, { STRIPE_WEBHOOK_SECRET: secret })).rejects.toThrow();
  });

  it("sans secret : l'avis est relu chez Stripe, sur le compte de la cave ; ce qui n'est pas un événement est refusé", async () => {
    const relu = vi.spyOn(stripe().events, "retrieve").mockResolvedValue(evt as never);
    await expect(avisVerifie(JSON.stringify(evt), null, {})).resolves.toMatchObject({ id: "evt_1" });
    expect(relu).toHaveBeenCalledWith("evt_1", {}, { stripeAccount: "acct_cave" });
    await expect(avisVerifie(JSON.stringify({ id: "pas_un_evt" }), null, {})).rejects.toThrow(/illisible/);
    await expect(avisVerifie("pas du json", null, {})).rejects.toThrow();
    expect(relu).toHaveBeenCalledTimes(1);
  });
});

describe("L'adresse des avis, installée au build", () => {
  const URL = "https://encave.example/api/paiement/stripe";
  it("absente : créée pour les comptes des caves (Connect), avec les trois événements", async () => {
    vi.spyOn(stripe().webhookEndpoints, "list").mockResolvedValue({ data: [] } as never);
    const cree = vi.spyOn(stripe().webhookEndpoints, "create").mockResolvedValue({} as never);
    expect(await installerWebhook(URL)).toBe("cree");
    expect(cree).toHaveBeenCalledWith(expect.objectContaining({ url: URL, connect: true, enabled_events: [...EVENEMENTS] }));
  });
  it("déjà là : rien ; un événement manque : remise à jour ; désactivée : recréée", async () => {
    const liste = vi.spyOn(stripe().webhookEndpoints, "list");
    const maj = vi.spyOn(stripe().webhookEndpoints, "update").mockResolvedValue({} as never);
    const cree = vi.spyOn(stripe().webhookEndpoints, "create").mockResolvedValue({} as never);
    liste.mockResolvedValueOnce({ data: [{ id: "we_1", url: URL, status: "enabled", enabled_events: [...EVENEMENTS] }] } as never);
    expect(await installerWebhook(URL)).toBe("a_jour");
    liste.mockResolvedValueOnce({ data: [{ id: "we_1", url: URL, status: "enabled", enabled_events: ["account.updated"] }] } as never);
    expect(await installerWebhook(URL)).toBe("mis_a_jour");
    expect(maj).toHaveBeenCalledWith("we_1", { enabled_events: [...EVENEMENTS] });
    liste.mockResolvedValueOnce({ data: [{ id: "we_1", url: URL, status: "disabled", enabled_events: [...EVENEMENTS] }] } as never);
    expect(await installerWebhook(URL)).toBe("cree");
    expect(cree).toHaveBeenCalledTimes(1);
  });
  it("au build : seulement en production, avec une clé, à l'adresse publique de l'app", async () => {
    const installer = vi.fn(async () => "cree" as const);
    expect(await installerAvis({}, installer)).toMatch(/pas de clé/);
    expect(await installerAvis({ ...ENV, VERCEL_ENV: "preview", VERCEL_PROJECT_PRODUCTION_URL: "encave.vercel.app" }, installer)).toMatch(/hors production/);
    expect(installer).not.toHaveBeenCalled();
    expect(await installerAvis({ ...ENV, VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "encave.vercel.app" }, installer)).toMatch(/créée/);
    expect(installer).toHaveBeenLastCalledWith("https://encave.vercel.app/api/paiement/stripe");
    await installerAvis({ ...ENV, VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "encave.vercel.app", ENCAVE_ADRESSE: "https://app.encave.ch/" }, installer);
    expect(installer).toHaveBeenLastCalledWith("https://app.encave.ch/api/paiement/stripe");
  });
});
