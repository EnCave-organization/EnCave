import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import PageModule from "./page";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/headers", () => ({ headers: () => new Headers() }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
vi.mock("@/db/offres", () => ({
  trouverCave: () => ({ nom: "Cave", couleur: "#800000", adresse: "Au caveau", langues: ["fr", "de", "en"] }),
}));
vi.mock("@/db/en-ligne", () => ({
  lireModule: () => ({
    jours: [], offre: {
      titre: "Besuch", lieu: "Am Bahnhof", lieuEnFrancais: false, personnesMin: 1, personnesMax: 10,
      prixEnfantCentimes: null, surDemande: true, options: [
        { id: "1", nom: "Planchette", prixCentimes: 1800, enFrancais: true },
        { id: "2", nom: "Wein", prixCentimes: 2400, enFrancais: false },
      ],
    },
  }),
}));

it("montre le lieu choisi et garde les deux options avec leur prix et la langue du texte de secours", async () => {
  render(await PageModule({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({ lang: "de", date: "2027-01-01", heure: "10:00" }) }));
  expect(screen.getByText("Am Bahnhof")).toBeVisible();
  expect(screen.getByText("Planchette")).toHaveAttribute("lang", "fr");
  expect(screen.getByText("Auf Französisch").closest("label")).toHaveTextContent(/Planchette.*18\s*CHF/);
  expect(screen.getByText("Wein").closest("label")).toHaveTextContent(/24\s*CHF/);
});
