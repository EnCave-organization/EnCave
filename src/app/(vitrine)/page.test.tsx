import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Accueil, { metadata } from "./page";
import { LIEN_DEMO, lienOuvrirCave } from "./liens";
import { OFFRE_DEMO, totalDemo } from "./sections/demo";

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

  it("écrit sous les prix la phrase de l'offre fondatrice, les prix fondateurs et l'essai", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector(".found"))).toBe(
      "Gratuit pendant le pilote, puis moitié prix à vie. Encore 5 places fondatrices. Moitié prix, c'est 45, 95 ou 195 CHF par mois. Ensuite, 30 jours d'essai, sans carte.",
    );
  });

  it("dit l'offre fondatrice de la même façon dans le hero, sous les prix et sous l'appel final", () => {
    const { container } = render(<Accueil />);
    const phrase = "Gratuit pendant le pilote, puis moitié prix à vie. Encore 5 places fondatrices.";
    expect(texte(container.querySelector(".hero .founders"))).toBe(phrase);
    expect(texte(container.querySelector(".found"))).toContain(phrase);
    expect(texte(container.querySelector(".final .note"))).toBe(`${phrase} Ensuite, 30 jours d'essai, sans carte.`);
    expect(texte(container)).not.toMatch(/Il en reste/);
  });

  it("écrit sous les boutons du hero « Sans commission, sans engagement. » et le lien discret vers la connexion", () => {
    const { container } = render(<Accueil />);
    const hero = container.querySelector(".hero")!;
    expect(texte(hero.querySelector(".assure"))).toBe("Sans commission, sans engagement.");
    const lien = [...hero.querySelectorAll("a")].find((a) => texte(a) === "Déjà client ? Se connecter");
    expect(lien?.getAttribute("href")).toBe("/connexion");
    expect(hero.querySelector(".assure li, ul")).toBeNull();
  });

  it("commence le sous-titre par « EnCave prend les réservations de votre cave valaisanne »", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector(".hero .sub"))).toMatch(/^EnCave prend les réservations de votre cave valaisanne, /);
  });

  it("emploie les mots simples : bouton de réservation, portails du tourisme, Tout ce qu'il y a dans Cave", () => {
    const { container } = render(<Accueil />);
    const t = texte(container);
    expect(t).toContain("Bouton de réservation pour votre site, lien et QR code");
    expect(t).not.toContain("Module, lien et QR code");
    expect(t).toContain("Portails du tourisme (valais.ch…)");
    expect(texte(container.querySelectorAll(".plan")[2].querySelector(".feat li"))).toBe("Tout ce qu'il y a dans Cave");
    expect(t).toContain("par Stripe, le service de paiement en ligne");
    expect(t).toContain("Par défaut, rien ne part sans vous. Si vous le décidez, il répond seul aux questions de disponibilité.");
    expect(t).not.toContain("Si vous le souhaitez, il répond seul");
  });

  it("montre dans la démo la vraie offre de la cave fictive : titre, vins, durée, prix et total calculé", () => {
    const { container } = render(<Accueil />);
    expect(OFFRE_DEMO.personnes).toBe(6);
    expect(totalDemo()).toBe(150);
    const demo = container.querySelector(".stage .phone")!;
    expect(texte(demo.querySelector(".oname"))).toBe("Dégustation des cépages autochtones");
    expect(texte(demo.querySelector(".ometa"))).toBe("5 vins · 1 h · 25 CHF par personne");
    expect(texte(demo.querySelector(".pcta"))).toContain("Réserver · 150 CHF");
    const aria = demo.getAttribute("aria-label")!;
    expect(aria).toContain("Dégustation des cépages autochtones");
    expect(aria).toContain("5 vins");
    expect(aria).toContain("25 francs par personne");
    expect(aria).toContain("6 personnes");
    expect(aria).toContain("150 francs");
    expect(aria).not.toContain("210");
    expect(texte(container)).not.toContain("210 CHF");
    expect(texte(container)).not.toContain("6 vins");
  });

  it("garde dans la démo les chiffres de la vraie cave fictive du seed", () => {
    const seed = readFileSync("src/db/seed.ts", "utf8");
    const exemple = seed.slice(seed.indexOf('"Dégustation des cépages autochtones"') - 400, seed.indexOf('"Dégustation des cépages autochtones"') + 80);
    expect(exemple).toContain(`dureeMinutes: ${OFFRE_DEMO.dureeMinutes}`);
    expect(exemple).toContain(`prixCentimes: ${OFFRE_DEMO.prixParPersonne * 100}`);
    expect(seed).toContain('"Cinq vins de nos cépages valaisans');
  });

  it("garde une FAQ sur les réservations prises au téléphone", () => {
    const { container } = render(<Accueil />);
    const q = [...container.querySelectorAll(".qa details")].find((d) => texte(d.querySelector("summary")).startsWith("Et les réservations prises au téléphone ?"));
    expect(texte(q!.querySelector(".a"))).toBe("Vous les ajoutez vous-même en quelques secondes depuis votre téléphone. Elles rejoignent la même liste que celles faites en ligne.");
  });

  it("écrit les métadonnées : titre, description, partage et adresse canonique", () => {
    expect(metadata.title).toBe("EnCave · Réservations de dégustations pour les caves du Valais");
    expect(metadata.description).toBe(
      "Dégustations, visites et événements : vos visiteurs réservent en ligne en français, en allemand et en anglais. Sans commission, fait à Fully, en Valais.",
    );
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      locale: "fr_CH",
      siteName: "EnCave",
      title: metadata.title,
      description: metadata.description,
    });
    const images = metadata.openGraph?.images as { url: string }[];
    expect(images[0].url).toBe("/vitrine/og-fully.jpg");
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.metadataBase).toBeInstanceOf(URL);
  });

  it("mène chaque « Ouvrir ma cave » à /connexion tant qu'aucune adresse de contact n'est donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")].filter((a) => texte(a).startsWith("Ouvrir ma cave"));
    expect(liens.length).toBeGreaterThanOrEqual(5);
    for (const a of liens) expect(a.getAttribute("href")).toBe(lienOuvrirCave());
    expect(lienOuvrirCave()).toBe("/connexion");
  });

  it("mène chaque « Ouvrir ma cave » à un e-mail préparé quand l'adresse de contact est donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")].filter((a) => texte(a).startsWith("Ouvrir ma cave"));
    expect(liens.length).toBeGreaterThanOrEqual(5);
    for (const a of liens) expect(a.getAttribute("href")).toBe("mailto:contact@exemple.test?subject=Ouvrir%20ma%20cave%20sur%20EnCave");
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
    expect(liens.some((a) => a.getAttribute("href") === "mailto:contact@exemple.test")).toBe(true);
    for (const a of liens) expect(a.getAttribute("href")).toMatch(/^mailto:contact@exemple\.test(\?subject=Ouvrir%20ma%20cave%20sur%20EnCave)?$/);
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

  it("montre « Se connecter » dans la barre, à toutes les tailles, vers la connexion", () => {
    const { container } = render(<Accueil />);
    const lien = container.querySelector("header.nav a.co")!;
    expect(texte(lien)).toBe("Se connecter");
    expect(lien.getAttribute("href")).toBe("/connexion");
  });

  it("garde six questions dans la FAQ, repliées au départ", () => {
    const { container } = render(<Accueil />);
    const questions = container.querySelectorAll(".qa details");
    expect(questions).toHaveLength(6);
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
