import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Accueil, { metadata } from "./page";
import { lienOuvrirCave } from "./liens";
import { rendreAlerte } from "@/domaine/notifications/regles";
import { ALERTE_DEMO, OFFRE_DEMO, totalDemo } from "./sections/demo";

const texte = (el: Element | null) => (el?.textContent ?? "").replace(/\s+/g, " ").trim();

afterEach(() => vi.unstubAllEnvs());

describe("landing « / »", () => {
  it("n'a qu'un seul titre de niveau 1", () => {
    const { container } = render(<Accueil />);
    const h1 = container.querySelectorAll("h1");
    expect(h1).toHaveLength(1);
    expect(texte(h1[0])).toBe("Le système de réservation des caves du Valais.");
  });

  it("écrit dans le HTML les trois formules et leurs prix normaux et fondateurs", () => {
    const { container } = render(<Accueil />);
    const plans = [...container.querySelectorAll(".plan")];
    expect(plans.map((p) => texte(p.querySelector(".pn")))).toEqual(["Essentiel", "Cave", "Domaine"]);
    expect(plans.map((p) => texte(p.querySelector(".nv")))).toEqual(["90", "190", "390"]);
    expect(plans.map((p) => texte(p.querySelector(".fv")))).toEqual(["45", "95", "195"]);
  });

  it("lie les deux pages légales dans le pied de page", () => {
    const { getByRole } = render(<Accueil />);
    expect(getByRole("link", { name: "Conditions d'utilisation" })).toHaveAttribute("href", "/conditions");
    expect(getByRole("link", { name: "Confidentialité" })).toHaveAttribute("href", "/confidentialite");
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
      "Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 5 places fondatrices. Moitié prix, c'est 45, 95 ou 195 CHF par mois. Pour les caves suivantes : 30 jours d'essai, sans carte.",
    );
  });

  it("dit l'offre fondatrice de la même façon sous les prix et sous l'appel final", () => {
    const { container } = render(<Accueil />);
    const phrase = "Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 5 places fondatrices.";
    expect(texte(container.querySelector(".found"))).toContain(phrase);
    expect(texte(container.querySelector(".final .note"))).toBe(`${phrase} Pour les caves suivantes : 30 jours d'essai, sans carte.`);
    expect(texte(container)).not.toMatch(/Il en reste/);
  });

  it("garde le hero court : ni prix, ni offre fondatrice, ni lien de connexion (Sam, 28.12.2026)", () => {
    const { container } = render(<Accueil />);
    const hero = container.querySelector(".hero")!;
    expect(texte(hero)).not.toMatch(/CHF|places? fondatrices?|Déjà client/);
    expect([...hero.querySelectorAll("a")].map(texte)).toEqual(["Ouvrir ma cave", "Voir une démo"]);
  });

  it("dit dès le hero ce qu'on vend : réserver sur le site de la cave, l'IA pour alléger le bureau (retour de Sam, 28.12.2026)", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector(".hero .sub"))).toBe("Vos visiteurs réservent leur dégustation directement sur votre site. L'IA traduit vos offres et prépare vos réponses, et vous passez moins de temps au bureau.");
  });

  it("montre juste après le hero les quatre fonctions, dans l'ordre : site, langues, réponses, carnet", () => {
    const { container } = render(<Accueil />);
    expect(container.querySelector(".hero")!.nextElementSibling?.id).toBe("fonctions");
    expect([...container.querySelectorAll("#fonctions h3")].map(texte)).toEqual([
      "La réservation, dans votre site",
      "Vos offres en trois langues",
      "Vos réponses déjà préparées",
      "Un seul carnet pour toute la cave",
    ]);
    expect(texte(container.querySelector("#fonctions"))).toContain("WordPress, Wix ou un autre site");
  });

  it("emploie les mots simples : bouton de réservation, portails du tourisme, Tout ce qu'il y a dans Cave", () => {
    const { container } = render(<Accueil />);
    const t = texte(container);
    expect(t).toContain("Bouton de réservation pour votre site, lien et QR code");
    expect(t).not.toContain("Module, lien et QR code");
    expect(t).toContain("Portails du tourisme (valais.ch…)");
    expect(texte(container.querySelectorAll(".plan")[2].querySelector(".feat li"))).toBe("Tout ce qu'il y a dans Cave");
  });

  it("décrit la réservation sans promettre de réponse automatique", () => {
    const { container } = render(<Accueil />);
    expect(texte(container)).not.toMatch(/répond à vos visiteurs|répond seul|réponse automatique|première réservation le jour même/i);
  });

  it("explique comment coller le message et envoyer la réponse", () => {
    const { container } = render(<Accueil />);
    const assistant = texte(container.querySelector("#assistant"));
    expect(assistant).toContain("Message collé");
    expect(assistant).toContain("Un message en allemand ? Collez-le");
    expect(assistant).toContain("Vous collez le message reçu.");
    expect(assistant).toContain("Vous relisez, puis vous envoyez.");
    expect(assistant).toContain("L'assistant fait partie de la formule Cave.");
    expect(assistant).toContain("La liaison directe avec votre e-mail et votre WhatsApp n'est pas encore ouverte.");
    expect(texte(container.querySelector(".qa"))).not.toContain("WhatsApp");
  });

  it("ne promet aucun envoi réel pendant les essais", () => {
    const { container } = render(<Accueil />);
    expect(texte(container)).not.toMatch(/rappel envoyé|confirmation envoyée|vos visiteurs reçoivent les messages/i);
    expect(texte(container.querySelector(".qa"))).toContain("Les e-mails sont encore en mode test.");
    expect(texte(container.querySelector("#prix .lead"))).toContain("Le paiement en ligne est encore en mode test.");
  });

  it("attend la fin de la dictée pour rédiger la fiche", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector("#comment"))).toContain("Vous dictez, EnCave écrit la fiche.");
    expect(texte(container)).not.toContain("pendant que vous parlez");
  });

  it.each([".plan:first-child", ".qa"])("précise quand les visiteurs recevront leurs e-mails dans %s", (selecteur) => {
    const { container } = render(<Accueil />);
    const texteEnvois = texte(container.querySelector(selecteur));
    expect(texteEnvois).toMatch(/e-mails (sont )?prêts/i);
    expect(texteEnvois).toMatch(/confirmation et rappel de la veille (dès|seront envoyés à) la mise en service de votre cave/i);
  });

  it("montre au vigneron l'expéditeur et l'objet de la vraie alerte par e-mail, et dit quand les e-mails partent", () => {
    const { container } = render(<Accueil />);
    const { sujet } = rendreAlerte(ALERTE_DEMO);
    expect(sujet).toBe("Nouvelle réservation · samedi 12 juin, 15:00 · 6 pers.");
    expect(texte(container.querySelector(".tele.cave .notif .sujet"))).toBe(sujet);
    // La vraie alerte part au nom de la cave (src/db/notifications.ts), pas d'EnCave.
    expect(texte(container.querySelector(".tele.cave .notif .de b"))).toBe(ALERTE_DEMO.caveNom);
    expect(texte(container.querySelector("#demo .note"))).toContain("Les e-mails partent dès la mise en service de votre cave.");
  });

  it("annonce les liaisons à venir dans la formule Cave", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelectorAll(".plan")[1])).toContain("L'assistant qui prépare vos réponses (e-mail et WhatsApp reliés : bientôt)");
  });

  it.each([".plan:nth-child(2)", ".qa"])("précise les validations pour le paiement dans %s", (selecteur) => {
    const { container } = render(<Accueil />);
    const offre = texte(container.querySelector(selecteur));
    expect(offre).toMatch(/après validation de votre cave par Stripe/i);
    expect(offre).toMatch(/TWINT.{0,55}cave par cave/);
  });

  it("réserve les connexions aux portails pour plus tard, sans supposer de clientèle", () => {
    const { container } = render(<Accueil />);
    const vision = texte(container.querySelector("#vision"));
    expect(vision).toContain("EnCave pourra publier vos offres");
    expect(vision).not.toMatch(/caves qui l'utilisent|reçoivent vos offres/);
    const domaine = texte(container.querySelectorAll(".plan")[2]);
    expect(domaine).toContain("Pas encore disponible");
    expect(domaine).toContain("Plus tard");
  });

  it("propose une visite à la cave et précise à qui appartiennent les clients", () => {
    const { container } = render(<Accueil />);
    expect(texte(container.querySelector("#fully .lead"))).toBe("EnCave est né à Fully, en Valais, au milieu des vignes. Pour les premières caves, je viens saisir vos offres avec vous.");
    expect(texte(container.querySelector("footer"))).toContain("Fully, Valais");
    const faq = texte(container.querySelector(".qa"));
    expect(faq).toContain("Qui met mes offres en ligne ?Pour les premières caves, je viens à la cave et nous le faisons ensemble, en une heure.");
    expect(faq).toContain("Mes clients, ils sont à qui ?À vous. Votre cave est séparée des autres.");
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
    expect(images[0].url).toBe("/vitrine/og-encave.jpg");
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
    expect(metadata.alternates?.canonical).toBe("/");
    expect(metadata.metadataBase).toBeInstanceOf(URL);
  });

  it("mène chaque « Ouvrir ma cave » à /inscription, avec ou sans adresse de contact", () => {
    for (const contact of ["", "contact@exemple.test"]) {
      vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", contact);
      const { container } = render(<Accueil />);
      const liens = [...container.querySelectorAll("a")].filter((a) => texte(a).startsWith("Ouvrir ma cave"));
      expect(liens.length).toBeGreaterThanOrEqual(5);
      for (const a of liens) expect(a.getAttribute("href")).toBe("/inscription");
      cleanup();
    }
    expect(lienOuvrirCave()).toBe("/inscription");
  });

  it("ne propose aucune démo à essayer librement : ni lien vers la cave fictive, ni « Essayer »", () => {
    const { container } = render(<Accueil />);
    const liens = [...container.querySelectorAll("a")];
    expect(liens.some((a) => /essayer/i.test(texte(a)))).toBe(false);
    expect(liens.some((a) => (a.getAttribute("href") ?? "").startsWith("/r/"))).toBe(false);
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
      "Ce que fait EnCave",
      "Démo",
      "Comment ça marche",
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

  it("garde neuf questions dans la FAQ, repliées au départ", () => {
    const { container } = render(<Accueil />);
    const questions = container.querySelectorAll(".qa details");
    expect(questions).toHaveLength(9);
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
