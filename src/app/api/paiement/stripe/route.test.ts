// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/** Relecture de la PR #76 : ce que la route des avis de Stripe fait de chaque avis (base et Stripe remplacés). */
const m = vi.hoisted(() => ({
  avisVerifie: vi.fn(),
  caveDuCompte: vi.fn(),
  noterEtatCompte: vi.fn(),
  confirmerPaiementStripe: vi.fn(),
  executerRemboursements: vi.fn(),
  envoyerPourCaveId: vi.fn(),
  apres: [] as (() => Promise<unknown>)[],
}));
vi.mock("next/server", () => ({ after: (f: () => Promise<unknown>) => m.apres.push(f) }));
vi.mock("@/connecteurs/paiement/stripe", async (avant) => ({ ...(await avant<object>()), avisVerifie: m.avisVerifie }));
vi.mock("@/db/compte-paiement", () => ({ caveDuCompte: m.caveDuCompte, noterEtatCompte: m.noterEtatCompte }));
vi.mock("@/db/paiements", () => ({ confirmerPaiementStripe: m.confirmerPaiementStripe, executerRemboursements: m.executerRemboursements }));
vi.mock("@/db/notifications", () => ({ envoyerPourCaveId: m.envoyerPourCaveId }));

const { POST } = await import("./route");
const avis = (corps = "{}") => new Request("https://encave.example/api/paiement/stripe", { method: "POST", body: corps, headers: { "stripe-signature": "sig" } });

beforeEach(() => {
  vi.clearAllMocks();
  m.apres.length = 0;
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_route");
  vi.stubEnv("PAIEMENTS_MODE", "");
});

describe("La route des avis de Stripe", () => {
  it("paiements simulés : rien n'est lu, réponse 200", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    const r = await POST(avis());
    expect(r.status).toBe(200);
    expect(m.avisVerifie).not.toHaveBeenCalled();
  });

  it("un avis non vérifié est refusé (400), sans rien écrire", async () => {
    m.avisVerifie.mockRejectedValue(new Error("signature"));
    const r = await POST(avis('{"id":"evt_x"}'));
    expect(r.status).toBe(400);
    expect(m.avisVerifie).toHaveBeenCalledWith('{"id":"evt_x"}', "sig");
    expect(m.confirmerPaiementStripe).not.toHaveBeenCalled();
  });

  it("un avis sans compte de cave (compte de la plateforme) est ignoré", async () => {
    m.avisVerifie.mockResolvedValue({ type: "checkout.session.completed", data: { object: { id: "cs_1" } } });
    expect((await POST(avis())).status).toBe(200);
    expect(m.confirmerPaiementStripe).not.toHaveBeenCalled();
  });

  it("compte modifié : l'état (prêt, TWINT) est noté pour la cave de ce compte, et pour elle seule", async () => {
    m.avisVerifie.mockResolvedValue({ type: "account.updated", account: "acct_cave", data: { object: { charges_enabled: true, details_submitted: true, capabilities: { twint_payments: "active" } } } });
    m.caveDuCompte.mockResolvedValue("cave-1");
    expect((await POST(avis())).status).toBe(200);
    expect(m.noterEtatCompte).toHaveBeenCalledWith("cave-1", { pret: true, twint: true, inscriptionFaite: true });
    m.caveDuCompte.mockResolvedValue(null);
    await POST(avis());
    expect(m.noterEtatCompte).toHaveBeenCalledTimes(1);
  });

  it("page payée : la réservation est confirmée, puis remboursements et messages partent après la réponse", async () => {
    m.avisVerifie.mockResolvedValue({ type: "checkout.session.completed", account: "acct_cave", data: { object: { id: "cs_1" } } });
    m.confirmerPaiementStripe.mockResolvedValue({ issue: "payee", caveId: "cave-1" });
    const r = await POST(avis());
    expect(await r.text()).toBe("payee");
    expect(m.confirmerPaiementStripe).toHaveBeenCalledWith("acct_cave", "cs_1", expect.any(Date));
    expect(m.envoyerPourCaveId).not.toHaveBeenCalled();
    m.executerRemboursements.mockRejectedValue(new Error("Stripe en panne"));
    m.envoyerPourCaveId.mockResolvedValue(undefined);
    await Promise.all(m.apres.map((f) => f()));
    // Un remboursement en panne n'empêche pas les messages : la tâche du soir le reprendra.
    expect(m.envoyerPourCaveId).toHaveBeenCalledWith("cave-1", expect.anything());
  });

  it("paiement TWINT arrivé plus tard (asynchrone) : traité pareil ; un paiement pas encore arrivé ne déclenche rien", async () => {
    m.avisVerifie.mockResolvedValue({ type: "checkout.session.async_payment_succeeded", account: "acct_cave", data: { object: { id: "cs_2" } } });
    m.confirmerPaiementStripe.mockResolvedValue({ issue: "payee", caveId: "cave-1" });
    expect(await (await POST(avis())).text()).toBe("payee");
    expect(m.apres).toHaveLength(1);
    m.confirmerPaiementStripe.mockResolvedValue({ issue: "attente", caveId: "cave-1" });
    expect(await (await POST(avis())).text()).toBe("attente");
    expect(m.apres).toHaveLength(1);
  });

  it("un autre événement est ignoré", async () => {
    m.avisVerifie.mockResolvedValue({ type: "charge.refunded", account: "acct_cave", data: { object: {} } });
    expect((await POST(avis())).status).toBe(200);
    expect(m.confirmerPaiementStripe).not.toHaveBeenCalled();
    expect(m.noterEtatCompte).not.toHaveBeenCalled();
  });
});
