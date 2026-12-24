// @vitest-environment node
import { expect, it, vi } from "vitest";
import { confirmerPaiementStripe } from "@/db/paiements";
import { GET } from "./route";

vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/db/offres", () => ({ trouverCavePublique: async () => ({
  demonstration: false, paiementCompte: "acct_test", paiementPret: true, paiementCompteReel: false,
}) }));
vi.mock("@/db/paiements", () => ({ confirmerPaiementStripe: vi.fn() }));

it("le retour d'un compte de test sur une vraie cave ne confirme rien", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_faux");
  try {
    await expect(GET(new Request("https://example.org/r/c/payer/j/retour?session=cs_test_1"), {
      params: Promise.resolve({ slug: "c", jeton: "j" }),
    })).rejects.toThrow("NEXT_REDIRECT");
    expect(confirmerPaiementStripe).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});
