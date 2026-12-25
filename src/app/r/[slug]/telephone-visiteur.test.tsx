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
    personnes: 2, options: [{ nom: "Walliser Platte", quantite: 2 }], devis: null, statut: jeton === "annulee" ? "annulee_cave" : jeton === "demande" ? "demandee" : "confirmee", etat: "passee", montantCentimes: null, paye: { centimes: 0 },
  }),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("next/headers", () => ({ headers: () => new Headers(), cookies: () => new Map() }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
vi.mock("@/db/offres", () => ({
  trouverCavePublique: (slug: string) => ({ demonstration: slug === "demo", demandeDelaiHeures: 48, nom: "Cave", couleur: "#800000", adresse, langues: ["fr", "de", "en"] }),
}));
vi.mock("@/db/en-ligne", () => ({
  cleFormulaire: () => "cle",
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

it("après une réservation, la démonstration dit qu'aucun e-mail ne part ; une vraie cave non", async () => {
  const merci = async (slug: string, jeton: string, lang: string) => {
    const { container, unmount } = render(await PageMerci({ params: Promise.resolve({ slug, jeton: [jeton] }), searchParams: Promise.resolve({ lang }) }));
    const texte = container.textContent;
    unmount();
    return texte;
  };
  expect(await merci("demo", "abc", "fr")).toContain("aucun e-mail ne part");
  expect(await merci("demo", "demande", "de")).toContain("keine E-Mails");
  expect(await merci("demo", "abc", "en")).toContain("no emails are sent");
  expect(await merci("demo", "annulee", "fr")).not.toContain("aucun e-mail");
  expect(await merci("cave", "abc", "fr")).not.toContain("aucun e-mail");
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

it("S5 — le lien personnel montre les options prises", async () => {
  render(await PageLienPersonnel({ params: Promise.resolve({ slug: "cave", jeton: "abc" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Zusatzangebote").nextElementSibling).toHaveTextContent("2 × Walliser Platte");
});

it.each([
  ["2026-12-31T10:00:00Z", /vor dem Besuch/, /innert/],
  ["2026-12-20T10:00:00Z", /innert 2 Tagen/, /vor dem Besuch\./],
])("S7 — le %s, le formulaire et la fin de la demande annoncent un délai tenable", async (maintenant, attendu, interdit) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(maintenant));
  try {
    const pages = [
      await PageModule({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({ lang: "de", date: "2027-01-01", heure: "10:00", etape: "coord" }) }),
      await PageMerci({ params: Promise.resolve({ slug: "cave", jeton: ["demande"] }), searchParams: Promise.resolve({}) }),
    ];
    for (const page of pages) {
      const { container, unmount } = render(page);
      expect(container).toHaveTextContent(attendu);
      expect(container).not.toHaveTextContent(interdit);
      unmount();
    }
  } finally {
    vi.useRealTimers();
  }
});
