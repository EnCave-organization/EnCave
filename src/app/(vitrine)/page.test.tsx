import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FORMULES, prixFondateur } from "@/lib/offre-commerciale";
import Accueil, { metadata } from "./page";
import { OFFRE_DEMO } from "./offre-demo";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

afterEach(() => vi.unstubAllEnvs());

describe("landing « / »", () => {
  it("dit en un titre et une phrase ce qu'est EnCave : l'agent, pour les caves du Valais", () => {
    const { container } = render(<Accueil />);
    const h1 = container.querySelectorAll("h1");
    expect([...h1].map(texte)).toEqual(["Toi à la vigne, ton agent au bureau."]);
    expect(texte(container.querySelector(".hero .sub"))).toBe("L'assistant IA des caves du Valais. Tu lui parles depuis la vigne, il prépare, tu valides.");
  });

  it("garde le hero court : ni prix, ni offre fondatrice, ni lien de connexion (Sam, 28.12.2026)", () => {
    const { container } = render(<Accueil />);
    const hero = container.querySelector(".hero")!;
    expect(texte(hero)).not.toMatch(/CHF|fondatrice|Déjà client/);
    expect([...hero.querySelectorAll("a")].map(texte)).toEqual(["Essayer gratuitement"]);
  });

  it("laisse essayer trois demandes dès le premier écran, annoncées comme des exemples", () => {
    const { container } = render(<Accueil />);
    const essai = container.querySelector(".hero .essai")!;
    const choix = [...essai.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(choix.map((c) => c.value)).toEqual(["inscrire", "repondre", "demander"]);
    expect(choix.map((c) => c.checked)).toEqual([true, false, false]);
    for (const c of choix) expect(essai.querySelector(`.s-${c.value}`), c.value).not.toBeNull();
    expect(texte(essai)).toContain("Exemples écrits d'avance.");
    // L'agent ne reçoit pas encore les messages : la cave les colle.
    expect(texte(essai.querySelector(".s-repondre"))).toContain("Message d'un client, collé par toi");
  });

  it("ne met Sam nulle part et ne propose à personne d'être rappelé (Sam, 29.12.2026)", () => {
    for (const contact of ["", "contact@exemple.test"]) {
      vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", contact);
      const { container } = render(<Accueil />);
      expect(texte(container)).not.toMatch(/\bSam\b|rappel(é|er|le) par|on vous rappelle|on te rappelle/i);
      expect(container.querySelector("form")).toBeNull();
      cleanup();
    }
  });

  it("tutoie la cave ; seul l'exemple de message à un visiteur vouvoie", () => {
    const { container } = render(<Accueil />);
    container.querySelectorAll(".vignette, .essai").forEach((e) => e.remove());
    expect(texte(container)).not.toMatch(/\b(vous|votre|vos)\b/i);
  });

  it("ne promet que ce qui existe : rien d'envoyé ni d'inscrit sans la cave, pas de liaison directe, lien ouvert après vérification", () => {
    const { container } = render(<Accueil />);
    const t = texte(container);
    expect(t).toContain("Par défaut, il n'inscrit rien et n'envoie aucune réponse sans toi.");
    expect(t).toContain("Aujourd'hui, tu copies le message dans EnCave.");
    expect(t).toContain("Ton lien s'ouvre dès que ta cave est vérifiée.");
    expect(t).toContain("Rien n'est facturé sans ton accord");
    expect(t).toContain("Aucune cave pour l'instant.");
    expect(t).not.toMatch(/tourne sans moi|répond seul|se remplissent|paies en ligne/i);
  });

  it("dit que la page de la cave peut être lue par les assistants IA, sans promettre qu'ils la citent (H-33)", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector("#demain"))).toContain("ils peuvent y lire tes dégustations, tes prix et ton prochain jour libre");
  });

  it("affiche les prix de l'offre commerciale, la formule avec l'agent en premier, sans vendre Domaine", () => {
    const { container } = render(<Accueil />);
    const plans = [...container.querySelectorAll(".plan")];
    const [essentiel, cave] = FORMULES;
    expect(plans.map((p) => texte(p.querySelector(".pn")))).toEqual([cave.nom, essentiel.nom]);
    expect(plans.map((p) => texte(p.querySelector(".fixe")))).toEqual([cave, essentiel].map((f) => String(f.prix)));
    expect(plans.map((p) => texte(p.querySelector(".was2")))).toEqual([cave, essentiel].map((f) => `5 premières caves : ${prixFondateur(f.prix)} CHF, à vie.`));
    expect(texte(container)).not.toContain("Domaine");
  });

  it("mène chaque « Essayer » à /inscription", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")].filter((a) => /^Essayer/.test(texte(a)));
    expect(liens.length).toBeGreaterThanOrEqual(4);
    for (const a of liens) expect(a.getAttribute("href")).toBe("/inscription");
    expect([...container.querySelectorAll("a")].some((a) => (a.getAttribute("href") ?? "").startsWith("/r/"))).toBe(false);
  });

  it("montre « Nous écrire » seulement quand une adresse de contact est donnée", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    expect(render(<Accueil />).container.querySelector('a[href^="mailto:"]')).toBeNull();
    cleanup();
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "contact@exemple.test");
    const lien = render(<Accueil />).container.querySelector('a[href^="mailto:"]');
    expect(texte(lien)).toBe("Nous écrire");
    expect(lien?.getAttribute("href")).toBe("mailto:contact@exemple.test");
  });

  it("donne à chaque ancre de la barre et du pied de page sa section", () => {
    const { container } = render(<Accueil />);
    const ancres = [...container.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute("href")!.slice(1));
    expect([...new Set(ancres)]).toEqual(expect.arrayContaining(["top", "fonctions", "demarrer", "prix", "faq"]));
    for (const id of ancres) expect(container.querySelector(`[id="${id}"]`), `section #${id}`).not.toBeNull();
  });

  it("garde les questions repliées au départ", () => {
    const { container } = render(<Accueil />);
    const questions = [...container.querySelectorAll(".qa details")];
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.some((d) => d.hasAttribute("open"))).toBe(false);
  });

  it("garde dans les exemples les chiffres de la vraie cave fictive du seed", () => {
    const seed = readFileSync("src/db/seed.ts", "utf8");
    const debut = seed.indexOf(`"${OFFRE_DEMO.titre}"`);
    const exemple = seed.slice(debut - 400, debut + 80);
    expect(exemple).toContain(`dureeMinutes: ${OFFRE_DEMO.dureeMinutes}`);
    expect(exemple).toContain(`prixCentimes: ${OFFRE_DEMO.prixParPersonne * 100}`);
    expect(seed).toContain('"Cinq vins de nos cépages valaisans');
  });

  it("écrit les métadonnées : titre, description, partage et adresse canonique", () => {
    expect(metadata.title).toBe("EnCave · L'assistant IA des caves du Valais");
    expect(metadata.openGraph).toMatchObject({ type: "website", locale: "fr_CH", siteName: "EnCave", title: metadata.title, description: metadata.description });
    expect((metadata.openGraph?.images as { url: string }[])[0].url).toBe("/vitrine/og-encave.jpg");
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.metadataBase).toBeInstanceOf(URL);
  });

  it("lie les deux pages légales dans le pied de page", () => {
    const { getByRole } = render(<Accueil />);
    expect(getByRole("link", { name: "Conditions d'utilisation" })).toHaveAttribute("href", "/conditions");
    expect(getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/confidentialite");
  });

  it("montre « Se connecter » dans la barre, à toutes les tailles, vers la connexion", () => {
    const { container } = render(<Accueil />);
    const lien = container.querySelector("header.nav a.co")!;
    expect(texte(lien)).toBe("Se connecter");
    expect(lien.getAttribute("href")).toBe("/connexion");
  });

  it("ne contient aucune adresse vercel.app, aucun lien absolu et aucune adresse e-mail en dur", () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    const { container } = render(<Accueil />);
    const html = container.innerHTML;
    expect(html).not.toMatch(/vercel\.app/);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/[\w.-]+@[\w-]+\.[a-z]{2,}/i);
  });

  it("mène « Déjà client ? Se connecter » à /connexion", () => {
    const { container } = render(<Accueil />);
    const lien = [...container.querySelectorAll("a")].find((a) => texte(a).startsWith("Déjà client"));
    expect(lien?.getAttribute("href")).toBe("/connexion");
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
