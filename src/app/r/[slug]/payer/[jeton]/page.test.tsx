import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { enLigneDisponible } from "@/connecteurs/paiement/prestataire";
import { preuvePaiement } from "@/domaine/module/regles";
import PagePayer from "./page";

vi.mock("@/db/offres", () => ({ trouverCavePublique: async () => ({ nom: "Cave", langues: ["fr"] }) }));
vi.mock("@/db/paiements", () => ({
  lirePaiementVisiteur: async () => ({ fournisseur: "stripe", langue: "fr", date: "2026-12-24", heure: "12:00", personnes: 2, aPayerCentimes: 13000 }),
}));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ enLigneDisponible: vi.fn(() => true), configPaiement: () => ({ mode: "reel" }) }));
vi.mock("../../commun", () => ({ Coquille: ({ children }: React.PropsWithChildren) => children }));
vi.mock("./actions", () => ({ payerAvecStripe: vi.fn(), payer: vi.fn() }));
vi.mock("@/composants/attente", () => ({ AttenteEnvoi: () => null }));

it("Stripe en cadre utilise un POST natif en pleine page", async () => {
  render(await PagePayer({
    params: Promise.resolve({ slug: "cave", jeton: "abc" }),
    searchParams: Promise.resolve({ cadre: "1", lang: "fr" }),
  }));
  const formulaire = screen.getByRole("button").closest("form");
  expect(formulaire).toHaveAttribute("target", "_top");
  expect(formulaire).toHaveAttribute("method", "post");
  expect(formulaire).toHaveAttribute("action", "/r/cave/payer/abc/ouvrir");
  expect(formulaire?.querySelector("[name=preuve]")).toHaveValue(preuvePaiement("cave", "abc"));
  expect(formulaire?.querySelector("[name=cadre]")).toBeNull();
});

it("hors cadre, Stripe garde l'action de la page hébergée", async () => {
  render(await PagePayer({
    params: Promise.resolve({ slug: "cave", jeton: "abc" }),
    searchParams: Promise.resolve({ lang: "de" }),
  }));
  const formulaire = screen.getByRole("button").closest("form");
  expect(formulaire).not.toHaveAttribute("target");
  expect(formulaire).not.toHaveAttribute("action", "/r/cave/payer/abc/ouvrir");
});

it("ancienne réservation sans prestataire : paiement sur place, aucun bouton de paiement", async () => {
  vi.mocked(enLigneDisponible).mockReturnValueOnce(false);
  render(await PagePayer({ params: Promise.resolve({ slug: "cave", jeton: "abc" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Vous payez sur place.")).toBeVisible();
  expect(screen.getByText(/contactez la cave/i)).toBeVisible();
  expect(screen.queryByRole("button")).toBeNull();
});
