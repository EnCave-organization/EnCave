import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Prix } from "./sections/prix";

const texte = (el: Element | null) => (el?.textContent ?? "").trim();

describe("interrupteur de prix", () => {
  it("part sur « Prix fondateur » tant qu'il reste des places : 45, 95 et 195 sont écrits dans le HTML par défaut", () => {
    const { container } = render(<Prix />);
    expect(screen.getByRole("button", { name: "Prix fondateur" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "founder");
    expect(container.querySelector(".seg")).toHaveAttribute("data-mode", "founder");
  });

  it("part sur « Prix normal » quand il ne reste plus de place fondatrice", async () => {
    vi.resetModules();
    vi.doMock("@/lib/offre-commerciale", async (original) => ({ ...(await original<typeof import("@/lib/offre-commerciale")>()), placesFondatricesRestantes: () => 0 }));
    const { Prix: PrixSansPlace } = await import("./sections/prix");
    const { container } = render(<PrixSansPlace />);
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "normal");
    vi.doUnmock("@/lib/offre-commerciale");
    vi.resetModules();
  });

  it("donne à chaque prix un texte accessible complet, et masque les chiffres animés aux lecteurs d'écran", () => {
    const { container } = render(<Prix />);
    const prix = [...container.querySelectorAll(".plan .price")];
    expect(prix.map((p) => p.getAttribute("aria-label"))).toEqual([
      "45 CHF par mois, prix fondateur à vie",
      "95 CHF par mois, prix fondateur à vie",
      "195 CHF par mois, prix fondateur à vie",
    ]);
    for (const p of prix) expect(p).toHaveAttribute("role", "img");
    for (const e of container.querySelectorAll(".nv, .fv")) expect(e).toHaveAttribute("aria-hidden", "true");
  });

  it("passe à 90, 190 et 390 sur « Prix normal », puis revient aux prix fondateurs", () => {
    const { container } = render(<Prix />);
    fireEvent.click(screen.getByRole("button", { name: "Prix normal" }));
    expect(screen.getByRole("button", { name: "Prix normal" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Prix fondateur" })).toHaveAttribute("aria-pressed", "false");
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "normal");
    expect([...container.querySelectorAll(".plan .price")].map((p) => p.getAttribute("aria-label"))).toEqual([
      "90 CHF par mois",
      "190 CHF par mois",
      "390 CHF par mois",
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Prix fondateur" }));
    expect(container.querySelector("#plans")).toHaveAttribute("data-mode", "founder");
    expect(container.querySelector(".plan .price")).toHaveAttribute("aria-label", "45 CHF par mois, prix fondateur à vie");
  });

  it("garde les deux prix dans le HTML, chaque chiffre dans son propre élément, pour que l'animation les fasse rouler", () => {
    const { container } = render(<Prix />);
    const cave = container.querySelectorAll(".plan")[1];
    expect([...cave.querySelectorAll(".nv .dg")].map((e) => texte(e))).toEqual(["1", "9", "0"]);
    expect([...cave.querySelectorAll(".fv .dg")].map((e) => texte(e))).toEqual(["9", "5"]);
  });
});
