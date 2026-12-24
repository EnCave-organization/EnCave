// @vitest-environment node
import { expect, it, vi } from "vitest";
import { ouvrirPaiementStripe } from "@/db/paiements";
import { POST } from "./route";

vi.mock("@/db/offres", () => ({ trouverCave: async () => ({ id: "cave" }) }));
vi.mock("@/db/notifications", () => ({ adresseApp: () => "https://encave.example" }));
vi.mock("@/db/paiements", () => ({
  ouvrirPaiementStripe: vi.fn(async () => ({ url: "https://checkout.example/session" })),
  confirmerPaiement: async () => "payee",
}));
vi.mock("@/db/reservations", () => ({}));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ configPaiement: () => ({ mode: "simulation" }) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

function ouvrir(moyen = "", provenance = "same-origin") {
  const req = new Request("https://encave.example/r/cave/payer/abc/ouvrir", {
    method: "POST",
    headers: { "sec-fetch-site": provenance, origin: "null" },
    body: new URLSearchParams({ lang: "de", cadre: "1", moyen }),
  });
  return POST(req, { params: Promise.resolve({ slug: "cave", jeton: "abc" }) });
}

it("refuse un POST provenant d'un autre site", async () => {
  expect((await ouvrir("", "cross-site")).status).toBe(403);
});

it("ouvre Stripe en GET et garde la langue sans le cadre au retour et à l'annulation", async () => {
  const reponse = await ouvrir();
  expect(reponse.status).toBe(303);
  expect(reponse.headers.get("location")).toBe("https://checkout.example/session");
  expect(ouvrirPaiementStripe).toHaveBeenCalledWith({ id: "cave" }, "abc", {
    succes: "https://encave.example/r/cave/payer/abc/retour?lang=de&session={CHECKOUT_SESSION_ID}",
    annulation: "https://encave.example/r/cave/payer/abc?lang=de",
  }, expect.any(Date));
});

it.each(["twint", "carte"])("en démonstration, %s revient à la réservation en pleine page", async (moyen) => {
  const reponse = await ouvrir(moyen);
  expect(reponse.status).toBe(303);
  expect(reponse.headers.get("location")).toBe("/r/cave/merci/abc?lang=de");
});
