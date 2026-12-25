import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import PageModule from "./page";
import PageMerci from "./merci/[[...jeton]]/page";
import PageLienPersonnel from "@/app/v/[slug]/[jeton]/page";
import { textesEnFrancais } from "@/domaine/offres/regles";

const adresse = "Rue du Vin 1";
function rendezVous(langue: "de" | "en") {
  return { lieu: adresse, lieuEnFrancais: textesEnFrancais(undefined, langue, 0, " Rue du  Vin 1 ", adresse).lieu };
}

vi.mock("@/app/v/[slug]/[jeton]/actions", () => ({}));
vi.mock("@/db/lien-personnel", () => ({
  lireParJeton: (_cave: unknown, jeton: string) => ({
    ...rendezVous("de"), langue: "de", offreTitre: "Besuch", date: "2027-01-01", heure: "10:00",
    personnes: 2, statut: jeton === "annulee" ? "annulee_cave" : "confirmee", etat: "passee", montantCentimes: null, paye: { centimes: 0 },
  }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/headers", () => ({ headers: () => new Headers() }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
vi.mock("@/db/offres", () => ({
  trouverCavePublique: () => ({ nom: "Cave", couleur: "#800000", adresse, langues: ["fr", "de", "en"] }),
}));
vi.mock("@/db/en-ligne", () => ({
  lireModule: (_cave: unknown, langue: string) => ({
    jours: [], offre: {
      titre: "Besuch", ...(langue === "en" ? rendezVous("en") : { lieu: "Am Bahnhof", lieuEnFrancais: false }), personnesMin: 1, personnesMax: 10,
      prixEnfantCentimes: null, surDemande: true, options: [
        { id: "1", nom: "Planchette", prixCentimes: 1800, enFrancais: true },
        { id: "2", nom: "Wein", prixCentimes: 2400, enFrancais: false },
      ],
    },
  }),
}));

it("une ancienne confirmation indique que la réservation est annulée", async () => {
  render(await PageMerci({ params: Promise.resolve({ slug: "cave", jeton: ["annulee"] }), searchParams: Promise.resolve({ lang: "fr" }) }));
  expect(screen.getByRole("heading", { name: "Cette réservation est annulée." })).toBeVisible();
  expect(screen.queryByText("C'est réservé")).toBeNull();
});

it("affiche l’adresse sans mention après le choix, sur la confirmation et sur le lien personnel", async () => {
  const slug = "cave";
  const searchParams = Promise.resolve({});
  const pages = [
    await PageModule({ params: Promise.resolve({ slug }), searchParams: Promise.resolve({ lang: "en", date: "2027-01-01", heure: "10:00" }) }),
    await PageMerci({ params: Promise.resolve({ slug, jeton: ["abc"] }), searchParams }),
    await PageLienPersonnel({ params: Promise.resolve({ slug, jeton: "abc" }), searchParams }),
  ];
  for (const [i, page] of pages.entries()) {
    const { unmount } = render(page);
    const adresses = screen.getAllByText(adresse);
    expect(adresses).toHaveLength(i === 0 ? 1 : 2);
    for (const texte of adresses) {
      expect(texte).not.toHaveAttribute("lang", "fr");
      expect(texte.parentElement).not.toHaveTextContent(/Auf Französisch|In French/);
    }
    unmount();
  }
});

it("montre le lieu choisi et garde les deux options avec leur prix et la langue du texte de secours", async () => {
  render(await PageModule({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({ lang: "de", date: "2027-01-01", heure: "10:00" }) }));
  expect(screen.getByText("Am Bahnhof")).toBeVisible();
  expect(screen.getByText("Planchette")).toHaveAttribute("lang", "fr");
  expect(screen.getByText("Auf Französisch").closest("label")).toHaveTextContent(/Planchette.*18\s*CHF/);
  expect(screen.getByText("Wein").closest("label")).toHaveTextContent(/24\s*CHF/);
});
