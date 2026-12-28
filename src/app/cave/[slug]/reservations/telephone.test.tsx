import { Activity } from "react";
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
vi.mock("./actions", () => ({ enregistrer: vi.fn(), modifier: vi.fn(), presence: vi.fn(), rembourser: vi.fn(), annuler: vi.fn() }));
vi.mock("../aujourdhui/actions", () => ({ noteDuJour: vi.fn() }));
vi.mock("@/db/reservations", () => ({
  chargerListe: () => ({ lignes: [], aVenir: 0, aTraiter: 1, offres: [] }),
  lireReservation: () => ({
    date: "2020-01-01", heure: "10:00", statut: "confirmee", id: "1", jeton: "jeton-prive", visiteur: { nom: "Claire", email: "claire@example.com" },
    offre: { modePaiement: "sur_place" }, montantCentimes: 0, options: [], paiements: [], historique: [], alertes: [{ id: "a", etat: "bloque", envoyeLe: null }], messages: [{ id: "m", type: "confirmation", langue: "fr", etat: "a_envoyer" }],
  }),
}));

it.each([["par_personne", 5000], ["sur_devis", null]] as const)("un déplacement conserve le prix accepté (%s)", (modePrix, prixCentimes) => {
  const offre: OffreSaisie = { id: "a", titre: "Visite", modePrix, prixCentimes, prixEnfantCentimes: null,
    personnesMin: 1, personnesMax: 10, surDemande: true, mode: "sur_demande", options: [], manques: {} };
  const donnees: DonneesSaisie = { offres: [offre], offreId: "a", jours: [], ouverts: [], creneaux: [],
    date: "2027-06-02", aujourdhui: "2027-06-01", horizon: "2027-08-01" };
  const edition = { id: "1", version: "v", date: "2027-06-01", heure: "10:00", adultes: 2, enfants: 0,
    remarques: "", nom: "Claire", options: [], prixDevisCentimes: null, montantCentimes: 8000, paye: 8000 };
  const { container } = render(<Saisie slug="cave" langueCave="fr" donnees={donnees} edition={edition} />);
  expect(container.querySelector('[name="montantAffiche"]')).toHaveValue("8000");
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  if (modePrix === "sur_devis") {
    expect(screen.getByText(/offre est maintenant sur devis/)).toBeVisible();
    expect(container.querySelector('button[type="submit"]')).toBeDisabled();
  } else {
    expect(screen.getByText(/Le total passe de 80 CHF à 150 CHF/)).toBeVisible();
  }
});

it.each([[8000, "20"], [10000, ""], [12000, ""], [null, ""], [0, "100"], [-100, ""]] as const)("préremplit seulement le trop-perçu pour un total de %s centimes", async (montantCentimes, attendu) => {
  const db = await import("@/db/reservations");
  const fiche = await db.lireReservation("cave", "1");
  const lecture = vi.spyOn(db, "lireReservation").mockResolvedValueOnce({ ...fiche!, montantCentimes, paiements: [
    { id: "p", sens: "encaissement", etat: "reussi", montantCentimes: 12000 },
    { id: "r", sens: "remboursement", etat: "en_attente", montantCentimes: 2000 },
  ] as NonNullable<typeof fiche>["paiements"] });
  try {
    const { container } = render(await PageReservation({ params: Promise.resolve({ slug: "cave", id: "1" }), searchParams: Promise.resolve({}) }));
    expect(container.querySelector('[name="montant"]')).toHaveValue(attendu);
  } finally {
    lecture.mockRestore();
  }
});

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
      ? "Remboursement fait. Un message part au visiteur."
      : "Remboursement fait.")).toBeVisible();
  } finally {
    controle.mockRestore();
  }
});

it("S1 — la case du mot pour le visiteur dit qu'il part tel quel, sans promettre une traduction", async () => {
  const { FormulaireAnnulation } = await import("./[id]/annuler/formulaire");
  render(<FormulaireAnnulation slug="cave" id="1" version="v" motifs={["Météo"]} refus={false} prevenu="Hans sera prévenu en allemand." retour="/" />);
  const mot = screen.getByLabelText("Un mot pour le visiteur (facultatif)");
  expect(mot).toHaveAttribute("placeholder", "Écris en français : il sera ajouté au message tel quel.");
});

it.each([
  ["un refus de saisie disparaît", {}, false],
  ["un premier envoi déjà arrivé reste dit", { premierEnvoi: "r1" }, true],
])("quitter l'écran et y revenir : %s", async (_, plus, reste) => {
  Element.prototype.scrollIntoView = vi.fn();
  const { enregistrer } = await import("./actions");
  vi.mocked(enregistrer).mockResolvedValueOnce({ erreur: "Cette adresse e-mail n'est pas complète.", ...plus });
  const offre: OffreSaisie = { id: "a", titre: "Visite", modePrix: "par_personne", prixCentimes: 4500, prixEnfantCentimes: 0,
    personnesMin: 1, personnesMax: 10, surDemande: true, mode: "sur_demande", options: [], manques: {} };
  const donnees: DonneesSaisie = { offres: [offre], offreId: "a", jours: [], ouverts: [], creneaux: [], date: "2027-06-02", aujourdhui: "2027-06-01", horizon: "2027-08-01" };
  const ecran = (mode: "visible" | "hidden") => <Activity mode={mode}><Saisie slug="cave" langueCave="fr" donnees={donnees} heureVoulue="10:00" /></Activity>;
  const { rerender } = render(ecran("visible"));
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Paul" } });
  fireEvent.click(screen.getByRole("button", { name: /^Enregistrer/ }));
  expect(await screen.findByText(/pas complète/)).toBeVisible();
  rerender(ecran("hidden"));
  rerender(ecran("visible"));
  expect(!!screen.queryByText(/pas complète/)).toBe(reste);
  expect(screen.getByLabelText("Nom")).toHaveValue("Paul");
});
