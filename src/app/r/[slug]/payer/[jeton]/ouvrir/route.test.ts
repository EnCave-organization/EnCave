// @vitest-environment node
import { expect, it, vi } from "vitest";
import { confirmerPaiement, ouvrirPaiementStripe } from "@/db/paiements";
import { trouverCavePublique } from "@/db/offres";
import { preuvePaiement } from "@/domaine/module/regles";
import { POST } from "./route";

vi.mock("@/db/offres", () => ({ trouverCavePublique: vi.fn(async () => ({ id: "cave", demonstration: true })) }));
vi.mock("@/db/notifications", () => ({ adresseApp: () => "https://encave.example" }));
vi.mock("@/db/paiements", () => ({
  ouvrirPaiementStripe: vi.fn(async () => ({ url: "https://checkout.example/session" })),
  confirmerPaiement: vi.fn(async () => "payee"),
}));
vi.mock("@/db/reservations", () => ({}));
const config = vi.hoisted(() => vi.fn(() => ({ mode: "simulation" })));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ configPaiement: config }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

function ouvrir(moyen = "", provenance: string | null = "same-origin", origin = "null") {
  const req = new Request("https://encave.example/r/cave/payer/abc/ouvrir", {
    method: "POST",
    headers: provenance === null ? { origin } : { "sec-fetch-site": provenance, origin },
    body: new URLSearchParams({ lang: "de", cadre: "1", moyen }),
  });
  return POST(req, { params: Promise.resolve({ slug: "cave", jeton: "abc" }) });
}

it.each([
  ["https://encave.example", 303],
  ["https://autre.example", 403],
  ["null", 403],
] as const)("sans Sec-Fetch-Site, contrôle Origin %s", async (origine, statut) => {
  expect((await ouvrir("", null, origine)).status).toBe(statut);
});

it("en mode réel, moyen=twint ne confirme aucun paiement", async () => {
  config.mockReturnValueOnce({ mode: "reel" });
  vi.mocked(confirmerPaiement).mockClear();
  const reponse = await ouvrir("twint");
  expect(reponse.headers.get("location")).toBe("/r/cave/payer/abc");
  expect(confirmerPaiement).not.toHaveBeenCalled();
});

it("refuse un POST provenant d'un autre site", async () => {
  expect((await ouvrir("", "cross-site", "https://encave.example")).status).toBe(403);
});

it("ouvre Stripe en GET et garde la langue sans le cadre au retour et à l'annulation", async () => {
  const reponse = await ouvrir();
  expect(reponse.status).toBe(303);
  expect(reponse.headers.get("location")).toBe("https://checkout.example/session");
  expect(ouvrirPaiementStripe).toHaveBeenCalledWith({ id: "cave", demonstration: true }, "abc", {
    succes: "https://encave.example/r/cave/payer/abc/retour?lang=de&session={CHECKOUT_SESSION_ID}",
    annulation: "https://encave.example/r/cave/payer/abc?lang=de",
  }, expect.any(Date));
});

it.each(["twint", "carte"])("en démonstration, %s revient à la réservation en pleine page", async (moyen) => {
  const reponse = await ouvrir(moyen);
  expect(reponse.status).toBe(303);
  expect(reponse.headers.get("location")).toBe("/r/cave/merci/abc?lang=de");
});

it.each(["twint", "carte", ""])("une vraie cave en mode test ne peut pas encaisser via ouvrir (%s)", async (moyen) => {
  vi.clearAllMocks();
  config.mockReturnValueOnce({ mode: "test" });
  vi.mocked(trouverCavePublique).mockResolvedValueOnce({ id: "cave", demonstration: false } as NonNullable<Awaited<ReturnType<typeof trouverCavePublique>>>);
  await ouvrir(moyen);
  expect(confirmerPaiement).not.toHaveBeenCalled();
  expect(ouvrirPaiementStripe).not.toHaveBeenCalled();
});

it.each([
  ["", "", 403], ["null", "", 403], ["null", "autre", 403],
  ["", "abc", 303], ["null", "abc", 303], ["https://autre.example", "abc", 403],
] as const)("ancien navigateur, origine %s, preuve pour %s", async (origin, jeton, statut) => {
  const req = new Request("https://encave.example/r/cave/payer/abc/ouvrir", {
    method: "POST", headers: origin ? { origin } : {},
    body: new URLSearchParams({ preuve: jeton ? preuvePaiement("cave", jeton) : "" }),
  });
  expect((await POST(req, { params: Promise.resolve({ slug: "cave", jeton: "abc" }) })).status).toBe(statut);
});
