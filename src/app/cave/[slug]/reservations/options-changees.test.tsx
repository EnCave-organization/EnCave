import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Saisie, type Edition } from "./saisie";
import { enregistrer, modifier } from "./actions";
import type { DonneesSaisie } from "./saisie-donnees";
import { cleBrouillon } from "./brouillons";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";

// Une option choisie, puis changée par la cave avant l'envoi : l'écran le dit une fois, jamais une réservation amputée en silence.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(async () => ({})), chercherVisiteur: vi.fn(async () => null) }));
beforeEach(() => (vi.clearAllMocks(), sessionStorage.clear()));

const date = "2027-01-16";
const offre = (id: string, options: DonneesSaisie["offres"][number]["options"]): DonneesSaisie["offres"][number] =>
  ({ id, titre: `Offre ${id}`, modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 1, personnesMax: 12, surDemande: false, mode: "reguliers", options, manques: {} });
const donnees = (...options: DonneesSaisie["offres"][number]["options"]): DonneesSaisie => ({
  offres: [offre("a", options), offre("b", [])], offreId: "a", date, aujourdhui: "2026-12-25", horizon: "2027-06-23",
  creneaux: [{ heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert" }],
});
const avant = { id: "vieille", nom: "Planchette", prixCentimes: 1800 };
const apres = { id: "neuve", nom: "Planchette", prixCentimes: 2300 };
const verre = { id: "verre", nom: "Verre", prixCentimes: 900 };
const ecran = (d: DonneesSaisie, m: Partial<Parameters<typeof Saisie>[0]> = {}) => <Saisie slug="cave" langueCave="fr" donnees={d} cleSoumission="cle" {...m} />;
const quantite = (nom: string) => screen.getByLabelText(`Quantité : ${nom}`);
const envoyer = () => act(async () => void fireEvent.submit(screen.getByRole("form")));
const envoye = (n = 0) => vi.mocked(enregistrer).mock.calls[n][2];

it("retour sur l'écran après un changement de prix : rien ne part avant de l'avoir dit, puis la saisie s'enregistre", async () => {
  const { rerender } = render(ecran(donnees(avant, verre)));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  fireEvent.change(quantite("Verre"), { target: { value: "2" } });
  rerender(ecran(donnees(apres, verre)));
  await envoyer();
  expect(enregistrer).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(MESSAGES_RESERVATION.options);
  expect(quantite("Planchette")).toBeVisible();
  expect(quantite("Verre")).toHaveValue(2);
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  await envoyer();
  expect(envoye().get("quantite-neuve")).toBe("1");
  expect(envoye().get("quantite-verre")).toBe("2");
});

it("le total montré part avec la saisie ; refusée pour un prix changé, elle reste et montre le total du jour", async () => {
  vi.mocked(enregistrer).mockResolvedValueOnce({ erreur: MESSAGES_RESERVATION.prixChange });
  const auPrix = (prixCentimes: number) => ({ ...donnees(), offres: [{ ...offre("a", []), prixCentimes }] });
  const { rerender } = render(ecran(auPrix(2500)));
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Anna" } });
  await envoyer();
  expect(envoye().get("montantAffiche")).toBe("5000");
  rerender(ecran(auPrix(4000)));
  expect(screen.getByRole("alert")).toHaveTextContent(`Pas enregistré ${MESSAGES_RESERVATION.prixChange}`);
  expect(screen.getByLabelText("Nom")).toHaveValue("Anna");
  await envoyer();
  expect(envoye(1).get("montantAffiche")).toBe("8000");
});

it("option retirée : dit une fois, puis la cave enregistre sans elle", async () => {
  const { rerender } = render(ecran(donnees(avant)));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  rerender(ecran(donnees()));
  await envoyer();
  expect(screen.getByRole("alert")).toHaveTextContent(MESSAGES_RESERVATION.options);
  await envoyer();
  expect(enregistrer).toHaveBeenCalledOnce();
});

it("brouillon retrouvé après la connexion : l'option disparue se dit aussi", async () => {
  const valeurs = { offre: "a", date, heure: "10:00", nom: "Anna", adultes: "2", enfants: "0", "quantite-vieille": "1", "quantite-verre": "0" };
  sessionStorage.setItem(cleBrouillon("m", "r"), JSON.stringify({ le: Date.now(), valeurs }));
  render(ecran(donnees(apres), { membre: "m", reprise: "r" }));
  await screen.findByText(/Saisie retrouvée/);
  await envoyer();
  expect(enregistrer).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(MESSAGES_RESERVATION.options);
});

it("option remise à zéro, ou autre événement choisi : rien à dire", async () => {
  const { rerender, unmount } = render(ecran(donnees(avant)));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  fireEvent.change(quantite("Planchette"), { target: { value: "0" } });
  rerender(ecran(donnees(apres)));
  await envoyer();
  expect(enregistrer).toHaveBeenCalledOnce();
  unmount();
  render(ecran(donnees(avant)));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  fireEvent.click(screen.getByRole("radio", { name: /Offre b/ }));
  await envoyer();
  expect(enregistrer).toHaveBeenCalledTimes(2);
  expect(envoye(1).get("offre")).toBe("b");
});

it("en modification, une quantité changée puis perdue se dit aussi", async () => {
  const edition: Edition = { id: "1", version: "v", date, heure: "10:00", adultes: 2, enfants: 0, remarques: "", nom: "Jean", options: [], prixDevisCentimes: null };
  const { rerender } = render(ecran(donnees(avant), { edition }));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  rerender(ecran(donnees(apres), { edition }));
  await envoyer();
  expect(modifier).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toHaveTextContent(MESSAGES_RESERVATION.options);
});

it("après une coupure réseau, le message ne dit pas « Pas enregistré » : l'envoi est peut-être arrivé", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const { rerender } = render(ecran(donnees(avant)));
  fireEvent.change(quantite("Planchette"), { target: { value: "1" } });
  await envoyer();
  rerender(ecran(donnees(apres)));
  await envoyer();
  expect(screen.getByRole("alert")).toHaveTextContent(`Le réseau a coupé : la réservation n'est pas confirmée. ${MESSAGES_RESERVATION.options}`);
  await envoyer();
  expect(envoye(1).get("soumission")).toBe(envoye(0).get("soumission"));
});
