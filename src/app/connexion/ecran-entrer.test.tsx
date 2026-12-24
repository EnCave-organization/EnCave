import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { EcranEntrer } from "./ecran-entrer";

vi.mock("@/app/acces", () => ({ sessionCourante: () => null, emailConnecte: () => null }));
vi.mock("./actions", () => ({ demanderCodeAction: vi.fn() }));

it.each([["inscription", "Ouvre ta cave"], ["connexion", "Entre dans ta cave"]] as const)("titre de %s", async (depuis, name) => {
  render(await EcranEntrer({ depuis, q: {} }));
  expect(screen.getByRole("heading", { name })).toBeVisible();
});
