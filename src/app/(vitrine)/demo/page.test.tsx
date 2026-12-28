import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Accueil from "../page";
import { LIEN_FILM_DEMO } from "../liens";
import { FILM } from "./film";
import PageDemo, { metadata } from "./page";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const publicDir = join(process.cwd(), "public");

describe("« Voir une démo » (/demo, D-103)", () => {
  it("présente une réponse préparée après collage du message dans les métadonnées", () => {
    expect(metadata.description).toContain("vous collez un message en allemand");
  });

  it("n'a qu'un titre de niveau 1 et se présente aux moteurs comme /demo", () => {
    const { container } = render(<PageDemo />);
    expect([...container.querySelectorAll("h1")].map(texte)).toEqual(["EnCave en une minute."]);
    expect(metadata.alternates?.canonical).toBe("/demo");
  });

  it("propose le film en deux formats, muet et sans rien télécharger avant que le bon format démarre", () => {
    const { container } = render(<PageDemo />);
    const videos = [...container.querySelectorAll("video")];
    expect(videos).toHaveLength(2);
    // Un seul film se charge : celui du format montré (ici paysage, sans téléphone). L'autre attend.
    expect(videos.map((v) => v.getAttribute("preload"))).toEqual(["auto", "none"]);
    for (const v of videos) {
      expect(v.hasAttribute("controls")).toBe(true);
      expect(v.muted).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toMatch(/^\/demo\/.+\.jpg$/);
    }
    expect(videos.map((v) => v.querySelector("source")?.getAttribute("src"))).toEqual([FILM.paysage.video, FILM.portrait.video]);
  });

  it("garde des vidéos et des images d'aperçu légères dans public/demo", () => {
    for (const f of Object.values(FILM)) {
      for (const fichier of [f.video, f.apercu]) {
        const chemin = join(publicDir, fichier);
        expect(existsSync(chemin), fichier).toBe(true);
      }
      // Budget : 6 Mo par film d'une minute, 200 Ko par aperçu (règle performance, téléphone en 4G).
      expect(statSync(join(publicDir, f.video)).size).toBeLessThan(6 * 1024 * 1024);
      expect(statSync(join(publicDir, f.apercu)).size).toBeLessThan(200 * 1024);
    }
  });

  it("n'a plus de légende sous la vidéo (retour de Sam, 5.12.2026)", () => {
    const { container } = render(<PageDemo />);
    expect(container.querySelector("#pdemo-scenes")).toBeNull();
    expect(container.querySelector("ol")).toBeNull();
    expect(texte(container.querySelector("main"))).not.toContain("Arrivé, d'un geste");
  });

  it("lance le film seul (muet), propose de remettre le son, et ne démarre rien en mouvement réduit", () => {
    const joue = vi.fn(() => Promise.resolve());
    HTMLMediaElement.prototype.play = joue;
    const original = window.matchMedia;
    const faux = (reduit: boolean) => (q: string) => ({ matches: q.includes("reduce") ? reduit : false, media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList;
    window.matchMedia = faux(false);
    const { container, unmount } = render(<PageDemo />);
    expect(joue).toHaveBeenCalledTimes(1);
    const bouton = [...container.querySelectorAll("button")].find((b) => texte(b) === "Activer le son")!;
    expect(bouton).toBeDefined();
    act(() => bouton.click());
    expect(texte(bouton)).toBe("Couper le son");
    expect(container.querySelector<HTMLVideoElement>("video.pdemo-paysage")!.muted).toBe(false);
    unmount();
    joue.mockClear();
    window.matchMedia = faux(true);
    render(<PageDemo />);
    expect(joue).not.toHaveBeenCalled();
    window.matchMedia = original;
  });

  it("dit d'où vient la musique du film, sans l'ancien crédit", () => {
    const { container } = render(<PageDemo />);
    expect(texte(container.querySelector("main"))).toContain("Musique originale, composée avec une IA.");
    expect(texte(container.querySelector("main"))).not.toMatch(/Bossa Antigua|CC BY/);
  });

  it("ne mène plus à la cave fictive, seulement à « Ouvrir ma cave »", () => {
    const { container } = render(<PageDemo />);
    const liens = [...container.querySelectorAll("a")];
    expect(liens.some((a) => (a.getAttribute("href") ?? "").startsWith("/r/"))).toBe(false);
    expect(liens.some((a) => texte(a).startsWith("Ouvrir ma cave"))).toBe(true);
    expect(liens.find((a) => a.querySelector('svg[aria-label="EnCave"]'))?.getAttribute("href")).toBe("/");
  });

  it("est reliée depuis la landing : « Voir une démo » en haut et le lien du film dans la section démo", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")];
    expect(liens.find((a) => texte(a) === "Voir une démo")?.getAttribute("href")).toBe(LIEN_FILM_DEMO);
    expect(container.querySelector(`#demo a[href="${LIEN_FILM_DEMO}"]`)).not.toBeNull();
    expect(LIEN_FILM_DEMO).toBe("/demo");
  });
});
