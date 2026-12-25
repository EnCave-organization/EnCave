import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { EcranEntrer } from "./ecran-entrer";

vi.mock("@/app/acces", () => ({ sessionCourante: () => null, emailConnecte: () => null }));
vi.mock("./actions", () => ({ demanderCodeAction: vi.fn() }));

it.each([["inscription", "Ouvre ta cave"], ["connexion", "Entre dans ta cave"]] as const)("titre de %s", async (depuis, name) => {
  render(await EcranEntrer({ depuis, q: {} }));
  expect(screen.getByRole("heading", { name })).toBeVisible();
});

it.each(["connexion", "inscription"] as const)("distingue les deux durées d'essai à l'entrée (%s)", async (depuis) => {
  const { container } = render(await EcranEntrer({ depuis, q: {} }));
  expect(container).toHaveTextContent("30 jours gratuits, sans carte. Pour les cinq caves fondatrices : trois mois gratuits au moins.");
});
