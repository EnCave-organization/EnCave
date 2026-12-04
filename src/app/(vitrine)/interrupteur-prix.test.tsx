import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Prix } from "./sections/prix";

const texte = (el: Element | null) => (el?.textContent ?? "").trim();

describe("interrupteur de prix", () => {
  it("part sur « Prix normal » : 90, 190 et 390 sont lus, 45, 95 et 195 sont masqués aux lecteurs d'écran", () => {
    const { container } = render(<Prix />);
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Prix fondateur" })).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "normal");
    for (const nv of container.querySelectorAll(".nv")) expect(nv).toHaveAttribute("aria-hidden", "false");
    for (const fv of container.querySelectorAll(".fv")) expect(fv).toHaveAttribute("aria-hidden", "true");
  });

  it("passe à 45, 95 et 195 sur « Prix fondateur », puis revient aux prix normaux", () => {
    const { container } = render(<Prix />);
    fireEvent.click(screen.getByRole("button", { name: "Prix fondateur" }));
    expect(screen.getByRole("button", { name: "Prix fondateur" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "founder");
    expect([...container.querySelectorAll(".fv")].map((e) => [texte(e), e.getAttribute("aria-hidden")])).toEqual([
      ["45", "false"],
      ["95", "false"],
      ["195", "false"],
    ]);
    for (const nv of container.querySelectorAll(".nv")) expect(nv).toHaveAttribute("aria-hidden", "true");

    fireEvent.click(screen.getByRole("button", { name: "Prix normal" }));
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "normal");
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "true");
  });

  it("garde chaque chiffre dans son propre élément, pour que l'animation les fasse rouler", () => {
    const { container } = render(<Prix />);
    expect([...container.querySelectorAll(".plan")[1].querySelectorAll(".nv .dg")].map((e) => texte(e))).toEqual(["1", "9", "0"]);
  });
});
