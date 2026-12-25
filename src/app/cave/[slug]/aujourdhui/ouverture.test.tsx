import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { ListePlusLoin } from "./ouverture";

vi.mock("./actions", () => ({ masquerListeAction: vi.fn(), ouvrirPasAction: vi.fn() }));

it("sans offre en ligne : la ligne ne dit pas « Fait », et mène à la première offre", () => {
  render(<ListePlusLoin slug="cave" publiee liste={[{ cle: "offre", fait: false }]} />);
  expect(screen.getByRole("link", { name: /Mettre ta première offre en ligne/ })).toHaveAttribute("href", "/premiers-pas/cave/offre");
  expect(screen.queryByText("Fait.")).toBeNull();
});
it("offre en ligne : cochée, sans lien", () => {
  render(<ListePlusLoin slug="cave" publiee liste={[{ cle: "offre", fait: true }]} />);
  expect(screen.getByText("Ta première offre est en ligne")).toBeVisible();
  expect(screen.queryByRole("link")).toBeNull();
});
