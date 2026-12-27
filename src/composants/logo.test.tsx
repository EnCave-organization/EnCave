import { readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { Loader } from "./loader";
import { Logo, Symbole } from "./logo";
import { SYMBOLE } from "./logo-traits";

describe("le logo (D-168)", () => {
  it("se lit « EnCave », avec un seul C en vin, à la troisième place", () => {
    const { container } = render(<Logo />);
    expect(screen.getByRole("img", { name: "EnCave" })).toBeTruthy();
    expect([...container.querySelectorAll("path")].map((p) => p.classList.contains("vin"))).toEqual([false, false, true, false, false, false]);
  });

  it("n'annonce pas deux fois le nom : le symbole et le loader sont muets", () => {
    render(<><Symbole /><Loader /><Loader texte="L'IA écrit…" /></>);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("status", { name: "Chargement" })).toBeTruthy();
  });

  it("l'icône de l'onglet a le même tracé que le symbole et suit le thème", () => {
    const svg = readFileSync("src/app/icon.svg", "utf8");
    expect(svg).toContain(SYMBOLE.traits[0].d);
    expect(svg).toContain("prefers-color-scheme:dark");
  });

  it("un raccourci sur l'écran d'accueil rouvre la page gardée, pas une autre", () => {
    expect(manifest()).not.toHaveProperty("start_url");
  });
});
