import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import PageLienPersonnel from "./page";

// E4.3 — Un client en retard ou perdu ouvre son lien après l'heure de la visite.
const visite = {
  id: "r", jamaisConfirmee: false, ecarteeParErreur: false, numero: 12, langue: "fr", etat: "passee", statut: "confirmee", offreTitre: "Dégustation", typeOffre: "degustation", date: "2027-01-05", heure: "10:00",
  personnes: 2, lieu: "Caveau", infosPratiques: "Parking derrière la cave", options: [], prixDevisCentimes: null, montantCentimes: null,
  paye: { centimes: 0, moyen: null }, annulationGratuiteHeures: 24, autresHeures: [],
};
let r = visite;
vi.mock("@/db/offres", () => ({ trouverCavePublique: () => ({ nom: "Cave Test", adresse: "Fully", telephone: "027 746 12 34", couleur: "#7a1f3d" }) }));
vi.mock("@/db/lien-personnel", () => ({ lireParJeton: () => r, langueDuLien: () => null }));
vi.mock("./actions", () => ({ accepterPrix: vi.fn(), annulerVisite: vi.fn(), changerHeure: vi.fn() }));
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => (vi.useRealTimers(), void (r = visite)));

const ouvrir = async (instant: string) => {
  vi.setSystemTime(new Date(instant));
  render(await PageLienPersonnel({ params: Promise.resolve({ slug: "test", jeton: "j" }), searchParams: Promise.resolve({}) }));
};

it("à 10:05 le jour même : le téléphone, le parking, et pas « a eu lieu »", async () => {
  await ouvrir("2027-01-05T10:05:00+01:00");
  expect(screen.getByRole("link", { name: "027 746 12 34" })).toHaveAttribute("href", "tel:+41277461234");
  expect(screen.getByText(/Parking derrière la cave/)).toBeVisible();
  expect(screen.queryByText(/a eu lieu/)).toBeNull();
});

it.each(["absente", "demandee", "a_payer"])("%s, le jour même après l'heure : il peut encore appeler, sans « a eu lieu » ni « confirmée »", async (statut) => {
  r = { ...visite, statut };
  await ouvrir("2027-01-05T10:20:00+01:00");
  expect(screen.getByRole("link", { name: "027 746 12 34" })).toBeVisible();
  expect(screen.queryByText(/a eu lieu|confirmée/)).toBeNull();
});

it("venu le jour même : la visite a eu lieu", async () => {
  r = { ...visite, statut: "venue" };
  await ouvrir("2027-01-05T12:00:00+01:00");
  expect(screen.getByText(/a eu lieu/)).toBeVisible();
});

it("le lendemain : la visite a eu lieu, sans téléphone", async () => {
  await ouvrir("2027-01-06T08:00:00+01:00");
  expect(screen.getByText(/a eu lieu/)).toBeVisible();
  expect(screen.queryByText("027 746 12 34")).toBeNull();
});

it("annulée le jour même : ni téléphone ni parking", async () => {
  r = { ...visite, etat: "annulee", statut: "annulee_cave" };
  await ouvrir("2027-01-05T09:00:00+01:00");
  expect(screen.queryByText("027 746 12 34")).toBeNull();
  expect(screen.queryByText(/Parking/)).toBeNull();
});

it.each([
  ["annulee_cave", true, /n'a pas pu accepter votre demande/],
  ["annulee_visiteur", true, /avez retiré cette demande/],
  ["annulee_cave", false, /Cette réservation est annulée/],
] as const)("%s, jamais confirmée : %s", async (statut, jamaisConfirmee, texte) => {
  r = { ...visite, etat: "annulee", statut, jamaisConfirmee };
  await ouvrir("2027-01-04T09:00:00+01:00");
  expect(screen.getByText(texte)).toBeVisible();
  expect(!!screen.queryByText(/Votre demande/)).toBe(jamaisConfirmee);
});

it("un doublon écarté par la cave ne se lit pas comme un refus", async () => {
  r = { ...visite, etat: "annulee", statut: "annulee_cave", jamaisConfirmee: true, ecarteeParErreur: true };
  await ouvrir("2027-01-04T09:00:00+01:00");
  expect(screen.getByText("Cette demande n'est plus active.")).toBeVisible();
  expect(screen.queryByText(/n'a pas pu accepter/)).toBeNull();
});

it("une demande restée sans réponse, le lendemain : pas de « merci de votre venue »", async () => {
  r = { ...visite, statut: "demandee" };
  await ouvrir("2027-01-06T09:00:00+01:00");
  expect(screen.getByText("Cette demande n'est plus active.")).toBeVisible();
  expect(screen.queryByText(/a eu lieu/)).toBeNull();
});

it("une demande en attente se retire, elle ne s'annule pas", async () => {
  r = { ...visite, etat: "attente", statut: "demandee" };
  await ouvrir("2027-01-04T09:00:00+01:00");
  expect(screen.getByRole("link", { name: "Retirer ma demande" })).toBeVisible();
  expect(screen.getByText(/Votre demande/)).toBeVisible();
  expect(screen.queryByText(/Annuler la réservation|Votre réservation/)).toBeNull();
});

it("E2.4 — prévenu que la cave ferme : le lien le dit, sans « Réservation confirmée »", async () => {
  r = { ...visite, etat: "modifiable", prevenuFerme: true } as typeof visite;
  await ouvrir("2027-01-01T10:00:00+01:00");
  expect(screen.getByText("Nous sommes fermés le jour de votre visite")).toBeVisible();
  expect(screen.queryByText("Réservation confirmée")).toBeNull();
  // Pas de visite fermée à noter dans son agenda.
  expect(document.querySelector('a[href$="/agenda.ics"]')).toBeNull();
});

it.each([["confirmee", /Nous sommes fermés/], ["venue", /a eu lieu/]])("E2.4 — prévenu d'une fermeture, le lendemain (%s)", async (statut, phrase) => {
  r = { ...visite, statut, prevenuFerme: true } as typeof visite;
  await ouvrir("2027-01-06T10:00:00+01:00");
  expect(screen.getByText(phrase)).toBeVisible();
  // Pas de « merci de votre venue » pour un jour fermé, sauf si la cave l'a noté venu.
  expect(screen.queryAllByText(/a eu lieu/)).toHaveLength(statut === "venue" ? 1 : 0);
});
