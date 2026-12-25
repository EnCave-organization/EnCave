import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { FormulaireOuvrir } from "./formulaire";

vi.mock("./actions", () => ({ chercherCaveAction: vi.fn(), ouvrirCaveAction: vi.fn() }));

it("affiche les deux durées d'essai avant l'ouverture de la cave", () => {
  render(<FormulaireOuvrir />);
  fireEvent.click(screen.getByRole("button", { name: "Ma cave n'est pas dans la liste" }));
  expect(screen.getByText("30 jours gratuits, sans carte. Trois mois au moins pour les cinq caves fondatrices.")).toBeVisible();
});
