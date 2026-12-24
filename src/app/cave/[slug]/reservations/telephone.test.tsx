import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import * as envoi from "./envoi";
import { Saisie } from "./saisie";
import PageReservations from "./page";
import PageReservation from "./[id]/page";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
let role = "proprietaire";
vi.mock("../donnees", () => ({ caveOu404: () => ({ acces: { role } }) }));
vi.mock("./actions", () => ({ enregistrer: vi.fn(), modifier: vi.fn(), presence: vi.fn() }));
vi.mock("../aujourdhui/actions", () => ({ noteDuJour: vi.fn() }));
vi.mock("@/db/reservations", () => ({
  chargerListe: () => ({ lignes: [], aVenir: 0, aTraiter: 1, offres: [] }),
  lireReservation: () => ({
    date: "2020-01-01", heure: "10:00", statut: "confirmee", id: "1", jeton: "jeton-prive", visiteur: { nom: "Claire", email: "claire@example.com" },
    offre: { modePaiement: "sur_place" }, montantCentimes: 0, options: [], paiements: [], historique: [], alertes: [{ id: "a", etat: "bloque", envoyeLe: null }], messages: [{ id: "m", type: "confirmation", langue: "fr", etat: "a_envoyer" }],
  }),
}));

it("démarre au minimum de l’offre choisie et recalcule le prix même pour une exception", () => {
  const offre: OffreSaisie = { id: "a", titre: "Visite", modePrix: "par_personne", prixCentimes: 4500, prixEnfantCentimes: 0,
    personnesMin: 4, personnesMax: 10, surDemande: false, mode: "reguliers", options: [], manques: {} };
  const donnees: DonneesSaisie = {
    offres: [offre, { ...offre, id: "b", titre: "Dégustation", personnesMin: 1 }],
    offreId: "b", jours: [], ouverts: [], creneaux: [], date: "2027-06-01", aujourdhui: "2027-06-01", horizon: "2027-08-01",
  };
  const vue = (offreId: string) => <Saisie slug="cave" langueCave="fr" donnees={{ ...donnees, offreId }} />;
  const { rerender } = render(vue("b"));
  expect(screen.getByLabelText("Combien (adultes)")).toHaveValue("2");
  rerender(vue("a"));
  expect(screen.getByLabelText("Combien (adultes)")).toHaveValue("4");
  expect(screen.getByText("4 à 10 personnes")).toBeVisible();
  expect(screen.getByText(/180\s*CHF/)).toBeVisible();
  fireEvent.click(screen.getByLabelText("Un de moins (adultes)"));
  expect(screen.getByText("Habituellement dès 4 personnes. Tu peux faire une exception.")).toBeVisible();
  expect(screen.getByText(/135\s*CHF/)).toBeVisible();
  fireEvent.click(screen.getByLabelText("Un de plus (enfants)"));
  expect(screen.queryByText(/Habituellement/)).toBeNull();
});

it("présente sept offres dans une liste accessible et respecte la capacité individuelle", () => {
  const offres: OffreSaisie[] = Array.from({ length: 7 }, (_, i) => ({
    id: String(i), titre: i === 6 ? "Visite des vignes en terrasses" : `Visite ${i}`, modePrix: "par_personne",
    prixCentimes: 4500, prixEnfantCentimes: 0, personnesMin: i === 6 ? 4 : 1, personnesMax: i === 6 ? 10 : 1,
    surDemande: false, mode: "reguliers", options: [], manques: {},
  }));
  const vue = (offreId: string) => <Saisie slug="cave" langueCave="fr" donnees={{
    offres, offreId, jours: [], ouverts: [], creneaux: [], date: "2027-06-01", aujourdhui: "2027-06-01", horizon: "2027-08-01",
  }} />;
  const { rerender } = render(vue("0"));
  const formulaire = within(screen.getByRole("form", { name: "Nouvelle réservation" }));
  const liste = formulaire.getByRole("combobox", { name: "Offre" });
  expect(liste.tagName).toBe("SELECT");
  expect(formulaire.getByText("1 personne")).toBeVisible();
  expect(formulaire.getByLabelText("Combien (adultes)")).toHaveValue("1");
  const visite = within(liste).getByRole("option", { name: "Visite des vignes en terrasses" });
  rerender(vue((visite as HTMLOptionElement).value));
  expect(formulaire.getByText("4 à 10 personnes")).toBeVisible();
  expect(formulaire.getByLabelText("Combien (adultes)")).toHaveValue("4");
});

it("oriente la liste vide vers la demande en attente", async () => {
  render(await PageReservations({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByRole("link", { name: "Voir la demande à traiter" })).toHaveAttribute("href", "/cave/cave/reservations?f=traiter");
});

it("identifie la cave comme destinataire de l’alerte sans adresse", async () => {
  render(await PageReservation({ params: Promise.resolve({ slug: "cave", id: "1" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Pas d’adresse d’alerte pour la cave")).toBeVisible();
});

it("une visite passée se corrige sans bouton principal d’arrivée", async () => {
  render(await PageReservation({ params: Promise.resolve({ slug: "cave", id: "1" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Visite passée · arrivée non renseignée")).toBeVisible();
  expect(screen.getByText("Cocher l'arrivée")).not.toBeVisible();
  fireEvent.click(screen.getByText("Corriger la présence"));
  expect(screen.getByText("Cocher l'arrivée")).toBeVisible();
  expect(screen.getByText("Cocher l'arrivée")).not.toHaveClass("ec-btn--primary");
  expect(screen.getByText("Absent")).toBeVisible();
});

it.each(["proprietaire", "bureau", "accueil"])("fiche et accès au lien personnel pour %s", async (profil) => {
  role = profil;
  try {
    const { container } = render(await PageReservation({ params: Promise.resolve({ slug: "cave", id: "1" }), searchParams: Promise.resolve({}) }));
    expect(container.innerHTML.includes("jeton-prive")).toBe(profil !== "accueil");
    expect(!!container.querySelector('a[href$="/messages/m"]')).toBe(profil !== "accueil");
  } finally {
    role = "proprietaire";
  }
});

it("donne un accès direct à la recherche", async () => {
  render(await PageReservations({ params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({}) }));
  expect(screen.getByRole("link", { name: "Rechercher" })).toHaveAttribute("href", "#recherche");
  expect(screen.getByRole("searchbox")).toHaveAttribute("id", "recherche");
});

it.each([true, false])("le toast de remboursement respecte le canal du visiteur (envoi possible %s)", async possible => {
  const controle = vi.spyOn(envoi, "peutPrevenir").mockReturnValue(possible);
  try {
    render(await PageReservation({
      params: Promise.resolve({ slug: "cave", id: "1" }),
      searchParams: Promise.resolve({ fait: "remboursee" }),
    }));
    expect(screen.getByText(possible
      ? "Remboursement fait. Le message au visiteur est prêt."
      : "Remboursement fait.")).toBeVisible();
  } finally {
    controle.mockRestore();
  }
});
