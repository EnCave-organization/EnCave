// @vitest-environment node
import { expect, it, vi } from "vitest";
import { rembourser } from "./stripe";

const creer = vi.hoisted(() => vi.fn());
vi.mock("./prestataire", () => ({ configPaiement: () => ({ cle: "factice" }) }));
vi.mock("stripe", () => ({ default: class { refunds = { create: creer }; } }));

it.each(["pending", "requires_action", null, "succeeded", "failed", "canceled"])(
  "Stripe %s : seul un succès explicite permet d'annoncer le remboursement",
  async (status) => {
    creer.mockResolvedValueOnce({ id: "re_test", status });
    const r = await rembourser("acct_test", "pi_test", 500, "test");
    expect(r.etat).toBe(status === "failed" || status === "canceled" ? "echoue" : "reussi");
    expect(r.differe).toBe(r.etat === "reussi" && status !== "succeeded");
  },
);
