import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { OffreModule } from "@/db/en-ligne";
import type { Langue } from "@/domaine/offres/choix";
import { DetailVisite } from "./detail";
import PageLienPersonnel from "@/app/v/[slug]/[jeton]/page";

// Semaine jouée le 25.12.2026 : S4 (parking et accès jamais montrés) et V2 (le client en retard n'a pas le numéro).
const INFOS = "Parking devant le caveau.\nSonne à la <porte> bleue.";
const etat = vi.hoisted(() => ({ cave: {} as object, r: {} as object }));
vi.mock("@/app/v/[slug]/[jeton]/actions", () => ({ accepterPrix: vi.fn(), annulerVisite: vi.fn(), changerHeure: vi.fn() }));
vi.mock("@/db/offres", () => ({ trouverCavePublique: () => ({ nom: "Cave", couleur: "#800000", adresse: "Rue du Vin 1", ...etat.cave }) }));
vi.mock("@/db/lien-personnel", () => ({
  lireParJeton: () => ({
    lieu: "Rue du Vin 1", lieuEnFrancais: false, infosPratiques: INFOS, langue: "de", offreTitre: "Besuch", date: "2027-01-01", heure: "10:00", numero: 1, personnes: 2,
    options: [], autresHeures: [], annulationGratuiteHeures: 24, devis: null, statut: "confirmee", etat: "modifiable", montantCentimes: null, paye: { centimes: 0 }, ...etat.r,
  }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const detail = (langue: Langue, infosPratiques: string) =>
  render(<DetailVisite langue={langue} age={16} offre={{ description: "", lieu: "Rue du Vin 1", lieuEnFrancais: false, infosPratiques, annulationGratuiteHeures: 24 } as OffreModule} />);
const lien = async (cave = {}, r = {}) => {
  Object.assign(etat, { cave, r });
  return render(await PageLienPersonnel({ params: Promise.resolve({ slug: "cave", jeton: "abc" }), searchParams: Promise.resolve({}) }));
};
const texteDeLaCave = () => screen.getByText((_, e) => e?.tagName === "SPAN" && e.textContent === INFOS);

// La page compare la date de la visite à aujourd'hui : l'horloge est figée une semaine avant.
beforeEach(() => {
  Object.assign(etat, { cave: {}, r: {} });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-25T12:00:00+01:00"));
});
afterEach(() => void vi.useRealTimers());

it.each([["fr", "Informations pratiques", null], ["de", "Praktische Informationen", "Auf Französisch"], ["en", "Practical information", "In French"]] as const)(
  "S4 — le détail de la visite montre les informations pratiques (%s), annoncées comme du français", (langue, titre, mention) => {
    const { container } = detail(langue, INFOS);
    expect(container).toHaveTextContent(titre);
    expect(texteDeLaCave()).toHaveAttribute("lang", "fr");
    if (mention) expect(container).toHaveTextContent(mention);
    else expect(container).not.toHaveTextContent(/En français/);
  });

it("S4 — un champ vide n'affiche rien dans le détail ni sur le lien personnel", async () => {
  const { container, unmount } = detail("fr", "");
  expect(container).not.toHaveTextContent("Informations pratiques");
  unmount();
  expect((await lien({}, { infosPratiques: "" })).container).not.toHaveTextContent("Praktische Informationen");
});

it.each(["modifiable", "trop_tard", "attente", "devis"])("S4 — le lien personnel montre les informations pratiques, visite à venir (%s)", async (e) => {
  const { container } = await lien({}, { etat: e });
  expect(container).toHaveTextContent(/Praktische Informationen.*Auf Französisch/);
  expect(texteDeLaCave()).toHaveAttribute("lang", "fr");
});

it.each([["passee", "2026-12-24"], ["annulee", "2027-01-01"]])("S4 et V2 — une visite %s ne montre plus ni accès ni téléphone", async (e, date) => {
  const { container } = await lien({ telephone: "027 555 01 20" }, { etat: e, date });
  expect(container).not.toHaveTextContent("Praktische Informationen");
  expect(screen.queryByRole("link", { name: "027 555 01 20" })).toBeNull();
});

it("V2 — le lien personnel donne le téléphone de la cave, à toucher pour appeler", async () => {
  await lien({ telephone: "027 555 01 20" });
  expect(screen.getByRole("link", { name: "027 555 01 20" })).toHaveAttribute("href", "tel:+41275550120");
});

it("V2 — sans numéro, pas de ligne ; un ancien réglage qui ne se compose pas reste écrit, sans lien", async () => {
  const { container, unmount } = await lien({ telephone: null });
  expect(container).not.toHaveTextContent("Telefon");
  unmount();
  await lien({ telephone: "027 555 01 20 ou 079 111 22 33" });
  expect(screen.getByText("027 555 01 20 ou 079 111 22 33")).toBeVisible();
  expect(screen.queryByRole("link", { name: /027/ })).toBeNull();
});

it("offre sur devis : la démonstration n'annonce pas de proposition par e-mail, une vraie cave si", () => {
  const offre = { description: "", lieu: "Rue du Vin 1", lieuEnFrancais: false, infosPratiques: "", modePrix: "sur_devis" } as OffreModule;
  const { rerender } = render(<DetailVisite langue="fr" age={16} offre={offre} />);
  expect(screen.getByText(/un prix par e-mail/)).toBeInTheDocument();
  rerender(<DetailVisite langue="fr" age={16} offre={offre} demonstration />);
  expect(screen.queryByText(/un prix par e-mail/)).toBeNull();
  expect(screen.getByText(/aucun e-mail ne part/)).toBeInTheDocument();
});
