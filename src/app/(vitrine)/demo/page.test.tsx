import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Accueil from "../page";
import { LIEN_DEMO, LIEN_FILM_DEMO } from "../liens";
import { FILM, SCENES } from "./film";
import PageDemo, { metadata } from "./page";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();
const publicDir = join(process.cwd(), "public");

describe("« Voir une démo » (/demo, D-103)", () => {
  it("n'a qu'un titre de niveau 1 et se présente aux moteurs comme /demo", () => {
    const { container } = render(<PageDemo />);
    expect([...container.querySelectorAll("h1")].map(texte)).toEqual(["EnCave en une minute."]);
    expect(metadata.alternates?.canonical).toBe("/demo");
  });

  it("propose le film en deux formats, sans rien télécharger avant la lecture", () => {
    const { container } = render(<PageDemo />);
    const videos = [...container.querySelectorAll("video")];
    expect(videos).toHaveLength(2);
    for (const v of videos) {
      expect(v.getAttribute("preload")).toBe("none");
      expect(v.hasAttribute("controls")).toBe(true);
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

  it("dit en texte ce que montre le film, pour qui ne le lance pas", () => {
    const { container } = render(<PageDemo />);
    const liste = container.querySelector("#pdemo-scenes");
    expect([...liste!.querySelectorAll("li")].map(texte)).toEqual(SCENES);
    for (const v of container.querySelectorAll("video")) expect(v.getAttribute("aria-describedby")).toBe("pdemo-scenes");
  });

  it("crédite la musique du film, comme le demande sa licence CC BY 4.0", () => {
    const { container } = render(<PageDemo />);
    expect(texte(container.querySelector("main"))).toContain("« Bossa Antigua », Kevin MacLeod (incompetech.com), licence CC BY 4.0");
  });

  it("mène ensuite à la vraie démo et à « Ouvrir ma cave »", () => {
    const { container } = render(<PageDemo />);
    const liens = [...container.querySelectorAll("a")];
    expect(liens.find((a) => texte(a).startsWith("Essayer vous-même"))?.getAttribute("href")).toBe(LIEN_DEMO);
    expect(liens.some((a) => texte(a).startsWith("Ouvrir ma cave"))).toBe(true);
    expect(liens.find((a) => texte(a) === "EnCave")?.getAttribute("href")).toBe("/");
  });

  it("est reliée depuis la landing : « Voir une démo » en haut et le lien du film dans la section démo", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")];
    expect(liens.find((a) => texte(a) === "Voir une démo")?.getAttribute("href")).toBe(LIEN_FILM_DEMO);
    expect(container.querySelector(`#demo a[href="${LIEN_FILM_DEMO}"]`)).not.toBeNull();
    expect(LIEN_FILM_DEMO).toBe("/demo");
  });
});
