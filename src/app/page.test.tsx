import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Accueil from "./page";

describe("page d'accueil", () => {
  it("affiche le nom EnCave comme titre unique", () => {
    render(<Accueil />);
    expect(screen.getByRole("heading", { level: 1, name: "EnCave" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading")).toHaveLength(1);
  });
});
