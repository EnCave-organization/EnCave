import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ESSAI_JOURS, FORMULES, prixFondateur } from "@/lib/offre-commerciale";
import Accueil, { metadata } from "./page";
import { Faq } from "./sections/faq";
import { Prix } from "./sections/prix";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

afterEach(() => vi.unstubAllEnvs());

describe("landing « / »", () => {
  it("dit en un titre et une phrase ce qu'est EnCave : l'agent, et le carnet de réservations", () => {
    const { container } = render(<Accueil />);
    const h1 = container.querySelectorAll("h1");
    expect([...h1].map(texte)).toEqual(["Toi à la vigne, ton agent au bureau."]);
    expect(texte(container.querySelector(".hero .sub"))).toContain("EnCave, le carnet de réservations de ta cave. La réponse est prête, tu relis et tu envoies.");
  });

  it("garde le hero court : ni prix, ni offre fondatrice, ni lien de connexion (Sam, 28.12.2026)", () => {
    const { container } = render(<Accueil />);
    const hero = container.querySelector(".hero")!;
    expect(texte(hero)).not.toMatch(/CHF|fondatrice|Déjà client/);
    expect([...hero.querySelectorAll("a")].map(texte)).toEqual(["Essayer gratuitement"]);
  });

  it("montre dès le premier écran une demande en trois étapes, sur un vrai écran d'une cave inventée", () => {
    const { container } = render(<Accueil />);
    const etapes = [...container.querySelectorAll<HTMLButtonElement>(".hero .v-etapes button")];
    expect(etapes.map((b) => texte(b.querySelector("b")))).toEqual(["Tu colles le message", "L’agent le lit", "Ta réponse est prête"]);
    const enCours = () => etapes.map((b) => b.getAttribute("aria-pressed"));
    const defile = () => container.querySelector<HTMLElement>(".hero .v-ecran")!.style.getPropertyValue("--defile");
    expect(enCours()).toEqual(["true", "false", "false"]);
    const depart = defile();
    fireEvent.click(etapes[2]);
    expect(enCours()).toEqual(["false", "false", "true"]);
    expect(defile()).not.toBe(depart);
    expect(texte(container.querySelector(".hero figcaption"))).toContain("cave inventée");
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

  it("tutoie la cave partout", () => {
    const { container } = render(<Accueil />);
    expect(texte(container)).not.toMatch(/\b(vous|votre|vos)\b/i);
  });

  it("ne promet que ce qui existe : rien d'envoyé ni d'inscrit sans la cave, pas de liaison directe, cave vérifiée avant d'ouvrir", () => {
    const { container } = render(<Accueil />);
    const t = texte(container);
    expect(t).toContain("Il n’inscrit rien et n’envoie aucune réponse sans toi, sauf si tu l’actives toi-même.");
    expect(t).toContain("Aujourd’hui tu copies le message et tu le colles.");
    expect(t).toContain("On vérifie que la cave est bien la tienne.");
    expect(t).toContain("Sans ton oui, rien n’est facturé.");
    expect(t).toContain("Aucune cave pour l’instant.");
    expect(t).not.toMatch(/tourne sans moi|répond seul|se remplissent|paies en ligne/i);
  });

  it("dit que les e-mails sont encore en test, jusqu'au passage en réel (docs/technique/bascule-reel.md)", () => {
    vi.stubEnv("EMAILS_MODE", "test");
    expect(texte(render(<Accueil />).container.querySelector(".formule .en-test"))).toContain("n’arrivent pour l’instant qu’à nos adresses d’essai");
    cleanup();
    for (const [cle, valeur] of [["EMAILS_MODE", "reel"], ["BREVO_API_KEY", "factice"], ["EMAILS_EXPEDITEUR", "reservations@example.com"]]) vi.stubEnv(cle, valeur);
    expect(render(<Accueil />).container.querySelector(".en-test")).toBeNull();
  });

  it("ne dit plus « aucune cave » dès que la première a signé", () => {
    const { container } = render(<Faq premieres aucuneCave={false} />);
    expect(texte(container)).not.toContain("Aucune cave");
    expect(texte(container)).toContain("Que veut dire « à vie »");
  });

  it("fait compter ses soirs au vigneron, sans annoncer de gain", () => {
    const { container } = render(<Accueil />);
    const total = container.querySelector(".total strong")!;
    expect(texte(total)).toBe("8 h 30");
    fireEvent.change(container.querySelector("#messages")!, { target: { value: "0" } });
    expect(texte(total)).toBe("4 h 30");
    expect(texte(container.querySelector("#calcul"))).not.toMatch(/CHF|économis/);
  });

  it("annonce les cinq premières caves et le prix d'après, sans « phase pilote », compte à rebours ni Domaine (D-192)", () => {
    const { container } = render(<Accueil />);
    const [essentiel, cave] = FORMULES;
    const prix = container.querySelector("#prix")!;
    expect(texte(prix.querySelector("h2"))).toBe("Les cinq premières caves commencent gratuitement.");
    expect(texte(prix.querySelector(".montant strong"))).toBe(String(prixFondateur(cave.prix)));
    expect(texte(prix)).toContain(`Au lieu de ${cave.prix} CHF. Aucune commission.`);
    expect(texte(prix)).toContain(`${prixFondateur(essentiel.prix)} CHF par mois au lieu de ${essentiel.prix}`);
    expect(texte(container)).not.toMatch(/pilote|profite|encore \d|Domaine/i);
  });

  it("passe seule à l'essai et au prix normal quand les cinq places sont prises", () => {
    const { container } = render(<><Prix premieres={false} emailsEnTest={false} /><Faq premieres={false} aucuneCave={false} /></>);
    expect(texte(container.querySelector(".montant strong"))).toBe(String(FORMULES[1].prix));
    expect(texte(container)).toContain(`${ESSAI_JOURS} jours gratuits, sans carte.`);
    expect(texte(container)).not.toMatch(/premières|trois mois|à vie|moitié/);
  });

  it("mène « Essayer » à l'offre, et l'offre à l'inscription, jamais à la cave fictive", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")];
    const vers = (debut: RegExp) => liens.filter((a) => debut.test(texte(a))).map((a) => a.getAttribute("href"));
    expect(vers(/^Essayer/)).toEqual(["#prix", "#prix"]);
    expect(vers(/^(Ouvrir|Préparer) ma cave/)).toEqual(["/inscription", "/inscription"]);
    expect(liens.some((a) => (a.getAttribute("href") ?? "").startsWith("/r/"))).toBe(false);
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
    expect([...new Set(ancres)]).toEqual(expect.arrayContaining(["top", "ia", "carnet", "prix", "questions"]));
    for (const id of ancres) expect(container.querySelector(`[id="${id}"]`), `section #${id}`).not.toBeNull();
  });

  it("garde les questions repliées au départ", () => {
    const { container } = render(<Accueil />);
    const questions = [...container.querySelectorAll(".qa details")];
    expect(questions.length).toBeGreaterThan(0);
    expect(questions.some((d) => d.hasAttribute("open"))).toBe(false);
  });

  it("sert des captures d'écran légères, présentes dans public", () => {
    const { container } = render(<Accueil />);
    const ecrans = [...container.querySelectorAll(".v-ecran img")].map((i) => decodeURIComponent(i.getAttribute("src")!).match(/\/vitrine\/ecrans\/[\w-]+\.webp/)![0]);
    expect(ecrans).toHaveLength(4);
    for (const f of ecrans) expect(statSync(join("public", f)).size, f).toBeLessThan(150 * 1024);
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
