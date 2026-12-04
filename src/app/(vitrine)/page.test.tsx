import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Accueil from "./page";
import { LIEN_DEMO, LIEN_OUVRIR_CAVE } from "./liens";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

afterEach(() => vi.unstubAllEnvs());

describe("landing « / »", () => {
  it("n'a qu'un seul titre de niveau 1", () => {
    const { container } = render(<Accueil />);
    const h1 = container.querySelectorAll("h1");
    expect(h1).toHaveLength(1);
    expect(texte(h1[0])).toBe("Vos dégustations se remplissent pendant que vous êtes à la vigne.");
  });

  it("écrit dans le HTML les trois formules et leurs prix normaux et fondateurs", () => {
    const { container } = render(<Accueil />);
    const plans = [...container.querySelectorAll(".plan")];
    expect(plans.map((p) => texte(p.querySelector(".pn")))).toEqual(["Essentiel", "Cave", "Domaine"]);
    expect(plans.map((p) => texte(p.querySelector(".nv")))).toEqual(["90", "190", "390"]);
    expect(plans.map((p) => texte(p.querySelector(".fv")))).toEqual(["45", "95", "195"]);
  });

  it("annonce Domaine « bientôt », sans bouton", () => {
    const { container } = render(<Accueil />);
    const domaine = container.querySelectorAll(".plan")[2];
    expect(texte(domaine)).toContain("Bientôt");
    expect(domaine.querySelector("a")).toBeNull();
  });

  it("écrit « soit 45, 95 ou 195 CHF par mois » dans la phrase des places fondatrices", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector(".found"))).toContain("soit 45, 95 ou 195 CHF par mois");
  });

  it("mène chaque « Ouvrir ma cave » à l'adresse de la constante", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")].filter((a) => texte(a).startsWith("Ouvrir ma cave"));
    expect(liens.length).toBeGreaterThanOrEqual(5);
    for (const a of liens) expect(a.getAttribute("href")).toBe(LIEN_OUVRIR_CAVE);
  });

  it("mène la démo à une adresse relative de la même application", () => {
    const { container } = render(<Accueil />);
    const demo = [...container.querySelectorAll("a")].find((a) => texte(a).startsWith("Essayer la démo"));
    expect(demo?.getAttribute("href")).toBe(LIEN_DEMO);
    expect(LIEN_DEMO.startsWith("/")).toBe(true);
  });

  it("mène « Déjà client ? Se connecter » à /connexion", () => {
    const { container } = render(<Accueil />);
    const lien = [...container.querySelectorAll("a")].find((a) => texte(a).startsWith("Déjà client"));
    expect(lien?.getAttribute("href")).toBe("/connexion");
  });

  it("masque le contact quand NEXT_PUBLIC_CONTACT_EMAIL est absente", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    const { container } = render(<Accueil />);
    expect(container.querySelector('a[href^="mailto:"]')).toBeNull();
    expect(texte(container)).not.toContain("Parler à Sam");
  });

  it("écrit le contact en mailto: quand NEXT_PUBLIC_CONTACT_EMAIL est donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll('a[href^="mailto:"]')];
    expect(liens.length).toBeGreaterThanOrEqual(1);
    for (const a of liens) expect(a.getAttribute("href")).toBe("mailto:contact@exemple.test");
    expect(texte(container)).toContain("Parler à Sam");
  });

  it("ne contient aucune adresse vercel.app, aucun lien absolu et aucune adresse e-mail en dur", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    const { container } = render(<Accueil />);
    const html = container.innerHTML;
    expect(html).not.toMatch(/vercel\.app/);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/[\w.-]+@[\w-]+\.[a-z]{2,}/i);
  });

  it("donne à chaque ancre de la barre et du pied de page sa section", () => {
    const { container } = render(<Accueil />);
    const ancres = [...container.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")!.slice(1));
    expect([...new Set(ancres)]).toEqual(expect.arrayContaining(["top", "comment", "demo", "vision", "prix", "faq"]));
    for (const id of ancres) expect(container.querySelector(`[id="${id}"]`), `section #${id}`).not.toBeNull();
  });

  it("a une barre avec les cinq liens de la maquette et un seul bouton « Ouvrir ma cave » dans la barre", () => {
    const { container } = render(<Accueil />);
    const barre = container.querySelector("header.nav")!;
    expect([...barre.querySelectorAll("a.lk")].map((a) => texte(a))).toEqual([
      "Comment ça marche",
      "Démo",
      "Où va EnCave",
      "Prix",
      "Questions",
    ]);
    expect(barre.querySelectorAll("a.btn")).toHaveLength(1);
  });

  it("garde cinq questions dans la FAQ, repliées au départ", () => {
    const { container } = render(<Accueil />);
    const questions = container.querySelectorAll(".qa details");
    expect(questions).toHaveLength(5);
    for (const d of questions) expect(d.hasAttribute("open")).toBe(false);
  });

  it("n'a ni bandeau défilant rouge ni curseur personnalisé", () => {
    const { container } = render(<Accueil />);
    expect(container.querySelector(".mq, .marquee, .curseur, .cursor")).toBeNull();
  });
});

function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = join(dossier, nom);
    return statSync(chemin).isDirectory() ? fichiers(chemin) : [chemin];
  });
}

describe("code de la vitrine", () => {
  const sources = [...fichiers("src/app/(vitrine)"), "src/lib/offre-commerciale.ts"].filter(
    (f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f),
  );

  it("ne touche jamais la base de données", () => {
    for (const f of sources) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/from ["'](@\/db|pg|drizzle-orm)/);
    }
  });
});
