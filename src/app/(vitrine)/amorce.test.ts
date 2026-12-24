import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { AMORCE } from "./amorce";

/** Joue le petit script du layout sur un conteneur factice, avec ou sans mouvement réduit. */
function jouer(mouvementReduit: boolean) {
  const classes = new Set<string>();
  const style: Record<string, string> = {};
  const conteneur = {
    classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) },
    style: { setProperty: (k: string, v: string) => (style[k] = v) },
  };
  const minuteries: (() => void)[] = [];
  const fenetre = {
    matchMedia: () => ({ matches: mouvementReduit }),
    screen: { height: 844 },
    setTimeout: (f: () => void) => minuteries.push(f),
    __vitrineAnimee: false,
  };
  new Function("conteneur", "window", "matchMedia", "screen", "setTimeout", AMORCE)(conteneur, fenetre, fenetre.matchMedia, fenetre.screen, fenetre.setTimeout);
  return { classes, style, minuteries, fenetre };
}

describe("script d'amorce du layout", () => {
  it("pose js-anim et la hauteur d'écran quand le mouvement est permis", () => {
    const { classes, style } = jouer(false);
    expect(classes.has("js-anim")).toBe(true);
    expect(style["--cap"]).toBe("844px");
  });

  it("ne cache rien en mouvement réduit : pas de js-anim", () => {
    const { classes } = jouer(true);
    expect(classes.has("js-anim")).toBe(false);
  });

  it("retire js-anim si l'animation ne s'est pas lancée à temps, pour que la page reste lisible", () => {
    const { classes, minuteries, fenetre } = jouer(false);
    expect(minuteries).toHaveLength(1);
    minuteries[0]();
    expect(fenetre.__vitrineAnimee).toBe(false);
    expect(classes.has("js-anim")).toBe(false);
  });

  it("laisse js-anim si l'animation s'est lancée", () => {
    const { classes, minuteries, fenetre } = jouer(false);
    fenetre.__vitrineAnimee = true;
    minuteries[0]();
    expect(classes.has("js-anim")).toBe(true);
  });
});

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

describe("gsap reste isolé", () => {
  it("n'est importé que par animations.tsx", () => {
    const sources = fichiers("src").filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    const importeurs = sources.filter((f) => /from ["']gsap/.test(readFileSync(f, "utf8")));
    expect(importeurs.map((f) => f.split(sep).slice(-2).join("/"))).toEqual(["(vitrine)/animations.tsx"]);
  });

  it("n'est chargé que par le chargeur dynamique, jamais directement par le layout ou la page", () => {
    for (const f of ["layout.tsx", "page.tsx"]) {
      expect(readFileSync(join("src/app/(vitrine)", f), "utf8"), f).not.toMatch(/from ["']\.\/animations["']/);
    }
    expect(readFileSync("src/app/(vitrine)/chargeur-animations.tsx", "utf8")).toMatch(/import\(["']\.\/animations["']\)/);
  });

  it("démarre en dernier dans la page : après tout le contenu, pour ne pas toucher le HTML avant son hydratation", () => {
    const page = readFileSync("src/app/(vitrine)/page.tsx", "utf8");
    expect(page.lastIndexOf("<ChargeurAnimations />")).toBeGreaterThan(page.lastIndexOf("<Pied />"));
  });
});
