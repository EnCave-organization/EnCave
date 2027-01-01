import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { montantReservation } from "@/domaine/reservations/regles";
import { montantEnLigne } from "@/domaine/paiement/regles";
import { formaterChf } from "@/domaine/offres/format";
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
const tarif = { modePrix: "par_personne", modePaiement: "acompte" };
const date = "2027-01-05", heure = "10:00";
vi.mock("@/db/en-ligne", () => ({
  cleFormulaire: () => "test",
  lireModule: () => ({
    fermeeJusquAu: "2027-01-04", mois: "2027-01-01", premierMois: "2027-01-01", dernierJour: "2027-02-28",
    jours: [{ date, creneaux: [{ heure, restantes: 12 }, { heure: "15:00", restantes: 10 }] }],
    offre: {
      titre: "Dégustation des cépages autochtones", description: "Prenez de bonnes chaussures.", lieu: "À la cave, Chemin des Murets 3, 1926 Fully",
      personnesMin: 2, personnesMax: 12, annulationGratuiteHeures: 24, dureeMinutes: 60,
      ...tarif, prixCentimes: 2500, prixEnfantCentimes: 500, acomptePourcent: 30,
      options: [{ id: "1", nom: "Planchette", prixCentimes: 1800 }],
    },
  }),
}));
const afficher = async (q: Record<string, string>) => render(await Page({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve(q) }));

it.each(["fr", "de", "en"])("déplie les consignes et le lieu en %s", async lang => {
  const { container } = await afficher({ lang });
  const detail = container.querySelector("details");
  expect(detail).toHaveTextContent("Prenez de bonnes chaussures.");
  expect(detail).toHaveTextContent("À la cave, Chemin des Murets 3");
  expect(detail).not.toHaveTextContent(/Langues|Sprachen|languages/i);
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

it("dit que l'offre a changé quand une option choisie n'existe plus, et fait refaire le choix", async () => {
  await afficher({ date, heure, etape: "coord", a: "2", o_ancienne: "2" });
  expect(screen.getByText(/La cave a modifié cette offre/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Combien serez-vous");
});

it("garde l'étape des coordonnées avec une option connue, ou une ancienne à zéro", async () => {
  await afficher({ date, heure, etape: "coord", a: "2", o_1: "2", o_ancienne: "0" });
  expect(screen.queryByText(/La cave a modifié cette offre/)).toBeNull();
  expect(screen.getByLabelText("E-mail")).toBeInTheDocument();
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

it("plafonne les options et les rabat quand le groupe diminue", async () => {
  const { container } = await afficher({ date, heure, o_1: "5" });
  const [a, enfant, option] = screen.getAllByRole("spinbutton");
  const bilan = container.querySelector(".mod-bilan");
  expect(option).toHaveValue(2);
  expect(bilan).toHaveTextContent(/86 CHF.*26 CHF/);
  fireEvent.input(enfant, { target: { value: "1" } });
  expect(option).toHaveAttribute("max", "3");
  fireEvent.input(option, { target: { value: "5" } });
  expect(option).toHaveValue(3);
  fireEvent.input(enfant, { target: { value: "0" } });
  expect(option).toHaveValue(2);
  for (const value of ["", "15", "-1", "1.5"]) {
    fireEvent.input(a, { target: { value } });
    expect(bilan).toHaveTextContent("— · Total—");
    expect(bilan).not.toHaveTextContent("CHF");
  }
});

it.each([
  ["par_personne", "acompte", 0, 5],
  ["par_personne", "complet", 1, 3],
  ["par_personne", "sur_place", 1, 8],
  ["gratuit", "aucun", 0, 0],
] as const)("reprend le prix du domaine pour %s, %s", async (modePrix, modePaiement, enfants, q) => {
  const offre = { modePrix, modePaiement, prixCentimes: 2500, prixEnfantCentimes: 500, acomptePourcent: 30 };
  const total = montantReservation(offre, 2, enfants, [{ nom: "Planchette", prixCentimes: 1800, quantite: Math.min(q, 2 + enfants) }])!;
  const paiement = montantEnLigne("confirmee", true, offre, total);
  Object.assign(tarif, { modePrix, modePaiement });
  try {
    for (const etape of ["", "coord"]) {
      const { container, unmount } = await afficher({ date, heure, etape, e: String(enfants), o_1: String(q) });
      expect(container.querySelector(".mod-total b")).toHaveTextContent(total ? formaterChf(total) : "Gratuit");
      if (paiement) expect(container.querySelector(".mod-bilan")).toHaveTextContent(formaterChf(paiement));
      if (paiement && etape) expect(container.querySelector(".mod-foot button")).toHaveTextContent(formaterChf(paiement));
      if (!paiement && total) expect(screen.getByText("Vous payez sur place.")).toBeVisible();
      unmount();
    }
  } finally {
    Object.assign(tarif, { modePrix: "par_personne", modePaiement: "acompte" });
  }
});

it("sert le plafond de l’offre, puis celui du groupe après hydratation", async () => {
  const page = await Page({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({ date, heure }) });
  const html = new DOMParser().parseFromString(renderToStaticMarkup(page), "text/html");
  expect(html.querySelector("#champ-o-1")?.getAttribute("max")).toBe("12");
  const { container } = render(page);
  expect(container.querySelector("#champ-o-1")).toHaveAttribute("max", "2");
});

it("masque les chiffres quand le cumul déborde, puis rétablit le prix", async () => {
  const { container } = await afficher({ date, heure });
  const [a, e, option] = screen.getAllByRole("spinbutton");
  for (const champ of [e, option]) {
    fireEvent.input(champ, { target: { value: "" } });
    expect(container.querySelector(".mod-total")).toHaveTextContent("— · Total—");
    fireEvent.input(champ, { target: { value: "0" } });
  }
  fireEvent.input(a, { target: { value: "8" } });
  fireEvent.input(e, { target: { value: "5" } });
  expect(container.querySelector(".mod-bilan")).not.toHaveTextContent(/CHF|personnes · Total/);
  expect(screen.getByText(/Ce nombre de personnes/)).toBeVisible();
  fireEvent.input(e, { target: { value: "4" } });
  expect(container.querySelector(".mod-total")).toHaveTextContent(/12 personnes.*220 CHF/);
});

it.each([["0", "2"], ["15", "0"], ["8", "5"]])("n’annonce pas un paiement pour %s adultes et %s enfants hors limites", async (a, e) => {
  const { container } = await afficher({ date, heure, a, e, etape: "coord" });
  expect(container.querySelector(".mod-foot button")).not.toHaveTextContent("CHF");
});

it("annonce la fermeture en cours puis évite le compteur à zéro", async () => {
  const calendrier = await afficher({ lang: "fr" });
  expect(screen.getByText(/Cave fermée jusqu’au 4 janvier/)).toBeVisible();
  calendrier.unmount();
  await afficher({ date: "2027-01-03", heure });
  expect(screen.getByText("Fermé ce jour")).toBeVisible();
  expect(screen.queryByRole("spinbutton")).toBeNull();
});

it("reprend les compteurs de l’entrée d’historique même si le serveur a rendu le choix initial", async () => {
  history.replaceState(null, "", "?a=3&e=1&o_1=1");
  try {
    const { container } = await afficher({ date, heure });
    expect(screen.getAllByRole("spinbutton").map(c => (c as HTMLInputElement).value)).toEqual(["3", "1", "1"]);
    expect(container.querySelector(".mod-bilan")).toHaveTextContent(/98\s*CHF/);
  } finally {
    history.replaceState(null, "", "/");
  }
});
