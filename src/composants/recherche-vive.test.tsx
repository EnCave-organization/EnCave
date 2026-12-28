import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ATTENTE_FRAPPE_MS, RechercheVive } from "./recherche-vive";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
beforeEach(() => {
  vi.useFakeTimers();
  replace.mockClear();
});
afterEach(() => vi.useRealTimers());

const vue = (texte = "") => <RechercheVive adresse="/liste" texte={texte} parametres={{ f: "toutes" }} libelle="Chercher" exemple="Nom" />;
const champ = () => screen.getByRole("searchbox", { name: "Chercher" });
const taper = (value: string) => fireEvent.change(champ(), { target: { value } });
const attendre = () => act(() => vi.advanceTimersByTime(ATTENTE_FRAPPE_MS));

it("cherche après la frappe, une seule fois, sans toucher Entrée", () => {
  render(vue());
  taper("Mu");
  taper("Mul");
  expect(replace).not.toHaveBeenCalled();
  attendre();
  expect(replace.mock.calls.map((c) => c[0])).toEqual(["/liste?q=Mul&f=toutes"]);
});

it("vider le champ rend la liste entière, même après une recherche sans résultat", () => {
  render(vue("zzz"));
  taper("");
  attendre();
  expect(replace.mock.calls[0][0]).toBe("/liste");
});

it("Entrée cherche tout de suite, et pas une deuxième fois ensuite", () => {
  render(vue());
  taper("Claire");
  fireEvent.submit(screen.getByRole("search"));
  attendre();
  expect(replace).toHaveBeenCalledTimes(1);
});

it("la réponse à « Mu » n'efface pas la suite de la frappe, le bouton retour remet l'ancienne recherche", () => {
  const { rerender } = render(vue());
  taper("Mu");
  attendre();
  taper("Muller");
  rerender(vue("Mu"));
  expect(champ()).toHaveValue("Muller");
  attendre();
  rerender(vue("Muller"));
  rerender(vue(""));
  expect(champ()).toHaveValue("");
});

it("quitter l'écran pendant la frappe annule la recherche", () => {
  const { unmount } = render(vue());
  taper("Mu");
  unmount();
  attendre();
  expect(replace).not.toHaveBeenCalled();
});

it("un retour pendant la frappe l'emporte : l'ancienne frappe ne relance rien", () => {
  const { rerender } = render(vue("Mu"));
  taper("Muller");
  rerender(vue(""));
  expect(champ()).toHaveValue("");
  attendre();
  expect(replace).not.toHaveBeenCalled();
});

it("retaper la recherche déjà affichée ne laisse pas partir la frappe d'avant", () => {
  render(vue("Mu"));
  taper("Mul");
  taper("Mu");
  attendre();
  expect(replace).not.toHaveBeenCalled();
});

it("revenir à la recherche affichée pendant qu'une autre charge la redemande", () => {
  render(vue("Mu"));
  taper("Mul");
  attendre();
  taper("Mu");
  attendre();
  expect(replace.mock.calls.map((c) => c[0])).toEqual(["/liste?q=Mul&f=toutes", "/liste?q=Mu&f=toutes"]);
});

it("une recherche abandonnée en route se relance avec Entrée", () => {
  render(vue());
  taper("Muller");
  attendre();
  // Un filtre a pris la place : l'adresse n'a jamais reçu « Muller ».
  fireEvent.submit(screen.getByRole("search"));
  expect(replace).toHaveBeenCalledTimes(2);
});
