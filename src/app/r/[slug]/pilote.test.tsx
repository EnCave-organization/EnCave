import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Page from "./page";
import { Heures } from "./heures";

afterEach(() => vi.unstubAllGlobals());

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/headers", () => ({ headers: () => new Headers(), cookies: () => new Map() }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ enLigneDisponible: vi.fn(() => true) }));
vi.mock("@/db/offres", () => ({ trouverCavePublique: () => ({
  nom: "Cave des Trois Murets", couleur: "#8a1c2c", langues: ["fr", "de", "en"], ageMaxEnfant: 15, ageMinimum: 18,
}) }));
const date = "2027-01-05", heure = "10:00";
vi.mock("@/db/en-ligne", () => ({
  cleFormulaire: () => "test",
  lireModule: () => ({
    mois: "2027-01-01", premierMois: "2027-01-01", dernierJour: "2027-02-28",
    jours: [{ date, creneaux: [{ heure, restantes: 12 }, { heure: "15:00", restantes: 10 }] }],
    offre: {
      titre: "Dégustation des cépages autochtones", description: "Prenez de bonnes chaussures.", lieu: "Au caveau, Chemin des Murets 3, 1926 Fully",
      languesParlees: ["fr", "de"], personnesMin: 2, personnesMax: 12, annulationGratuiteHeures: 24, dureeMinutes: 60,
      modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 500, modePaiement: "acompte", acomptePourcent: 30,
      options: [{ id: "1", nom: "Planchette", prixCentimes: 1800 }],
    },
  }),
}));
const afficher = async (q: Record<string, string>) => render(await Page({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve(q) }));

it.each(["fr", "de", "en"])("déplie les consignes et le lieu en %s", async lang => {
  const { container } = await afficher({ lang });
  const detail = container.querySelector("details");
  expect(detail).toHaveTextContent("Prenez de bonnes chaussures.");
  expect(detail).toHaveTextContent("Au caveau");
  expect(detail).toHaveTextContent(/Deutsch|allemand|German/i);
});

it("suit les trois compteurs et recalcule l’acompte", async () => {
  const { container } = await afficher({ date, heure });
  const bilan = container.querySelector(".mod-bilan");
  expect(bilan).toHaveTextContent(/50\s*CHF.*15\s*CHF/);
  for (const bouton of container.querySelectorAll(".mod-pas:last-child")) fireEvent.click(bouton);
  expect(bilan).toHaveTextContent(/98\s*CHF.*30\s*CHF/);
  fireEvent.input(screen.getAllByRole("spinbutton")[0], { target: { value: "2" } });
  expect(bilan).toHaveTextContent(/73\s*CHF/);
});

it("rappelle le total avant les coordonnées", async () => {
  const { container } = await afficher({ date, heure, etape: "coord" });
  expect(container.querySelector(".mod-bilan")).toHaveTextContent(/50\s*CHF/);
  expect(container.querySelector(".mod-bilan")!.compareDocumentPosition(screen.getByRole("heading", { level: 1 })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it("annonce le paiement sur place quand le paiement en ligne est indisponible", async () => {
  const { enLigneDisponible } = await import("@/connecteurs/paiement/prestataire");
  vi.mocked(enLigneDisponible).mockReturnValueOnce(false);
  await afficher({ date, heure });
  expect(screen.getByText("Vous payez sur place.")).toBeVisible();
  expect(screen.queryByText(/acompte/)).toBeNull();
});

it.each([true, false])("ne défile que si les heures débordent (mouvement réduit %s)", reduit => {
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("max-width") || reduit }));
  const { container, rerender } = render(<Heures>10:00</Heures>);
  const bloc = container.querySelector(".mod-times")!;
  bloc.scrollIntoView = vi.fn();
  rerender(<Heures date="2027-01-05">10:00</Heures>);
  expect(bloc.scrollIntoView).not.toHaveBeenCalled();
  vi.spyOn(bloc, "getBoundingClientRect").mockReturnValue(new DOMRect(0, innerHeight, 300, 100));
  rerender(<Heures date="2027-01-06">10:00</Heures>);
  expect(bloc.scrollIntoView).toHaveBeenCalledWith({ block: "nearest", behavior: reduit ? "instant" : "smooth" });
});
