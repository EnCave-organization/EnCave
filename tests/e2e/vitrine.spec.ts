import { expect, test, type Page } from "@playwright/test";

// La landing « / » (D-095), vue au téléphone (390 px).

/** Descend jusqu'en bas de la page, par étapes, pour que tout ce qui se dévoile en défilant se dévoile. */
async function descendre(page: Page) {
  const hauteur = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= hauteur; y += 600) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await page.waitForTimeout(60);
  }
}

async function verifierLargeur(page: Page) {
  const debordements = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.querySelectorAll(".vitrine *")].flatMap((el) => {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return [];
      const { right } = el.getBoundingClientRect();
      return right > window.innerWidth ? [{ element: el.outerHTML.slice(0, 100), right }] : [];
    });
  });
  expect(debordements).toEqual([]);
}

test("la page répond 200 et son titre de niveau 1 est visible", async ({ page }) => {
  const reponse = await page.goto("/");
  expect(reponse?.status()).toBe(200);
  await expect(page).toHaveTitle("EnCave · Réservations de dégustations pour les caves du Valais");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Le système de réservation des caves du Valais.");
});

for (const width of [390, 1440]) {
  test.describe(`largeur de ${width} px`, () => {
    // Sans animation, toutes les sections sont visibles et le décor défilant est au repos.
    test.use({ viewport: { width, height: 844 }, hasTouch: width === 390, reducedMotion: "reduce" });

    test("aucun élément visible ne dépasse, même avec la FAQ ouverte", async ({ page }) => {
      await page.goto("/");
      await verifierLargeur(page);
      await page.locator(".qa details").evaluateAll((questions) => questions.forEach((q) => q.setAttribute("open", "")));
      await verifierLargeur(page);
    });
  });
}

test("aucune erreur dans la console, de l'arrivée au bas de la page", async ({ page }) => {
  const erreurs: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") erreurs.push(`${m.type()} : ${m.text()}`);
  });
  page.on("pageerror", (e) => erreurs.push(`pageerror : ${e.message}`));
  await page.goto("/");
  await page.waitForFunction(() => window.__vitrineAnimee === true);
  await descendre(page);
  await page.waitForTimeout(300);
  expect(erreurs).toEqual([]);
});

test("un « ? » ne se retrouve jamais seul en début de ligne quand le titre est animé", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__vitrineAnimee === true);
  await expect(page.locator("h2 .wi", { hasText: /^[?!:;]$/ })).toHaveCount(0);
  await expect(page.locator("h2 .wi", { hasText: "allemand" })).toHaveText("allemand\u00a0?");
});

test("« Ouvrir ma cave » mène à /inscription, l'inscription en libre-service (D-099)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Ouvrir ma cave" }).first()).toHaveAttribute("href", "/inscription");
});

test("la landing ne propose plus d'essayer la démo librement : seulement le film", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Essayer/ })).toHaveCount(0);
  await expect(page.locator('a[href="/r/trois-murets"]')).toHaveCount(0);
});

test.describe("sans session", () => {
  // Une cave déjà connectée qui ouvre /connexion repart vers sa page « Aujourd'hui » :
  // ce test regarde le lien lui-même, donc sans la session du projet « telephone ».
  test.use({ storageState: { cookies: [], origins: [] } });

test("« Déjà client ? Se connecter » mène à /connexion depuis le pied de page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Déjà client ? Se connecter" })).toHaveCount(1);
  await page.getByRole("contentinfo").getByRole("link", { name: "Déjà client ? Se connecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
});

test("« Se connecter » de la barre du haut mène à /connexion, même au téléphone", async ({ page }) => {
  await page.goto("/");
  const lien = page.locator("header.nav").getByRole("link", { name: "Se connecter", exact: true });
  await expect(lien).toBeVisible();
  await lien.click();
  await expect(page).toHaveURL(/\/connexion$/);
});
});

test("l'interrupteur part sur le prix fondateur, passe aux prix normaux et revient", async ({ page }) => {
  await page.goto("/");
  const fondateur = page.getByRole("button", { name: "Prix fondateur" });
  const normal = page.getByRole("button", { name: "Prix normal" });
  await fondateur.scrollIntoViewIfNeeded();
  await expect(fondateur).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".plan .fv")).toHaveText(["45", "95", "195"]);
  await expect(page.locator(".plan .fv .dg").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".plan .nv .dg").first()).toHaveCSS("opacity", "0");

  await normal.click();
  await expect(normal).toHaveAttribute("aria-pressed", "true");
  await expect(fondateur).toHaveAttribute("aria-pressed", "false");
  // Les chiffres roulent (moins d'une seconde) ; le prix normal finit visible, le fondateur masqué.
  await expect(page.locator(".plan .nv")).toHaveText(["90", "190", "390"]);
  await expect(page.locator(".plan .nv .dg").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".plan .fv .dg").first()).toHaveCSS("opacity", "0");

  await fondateur.click();
  await expect(page.locator(".plan .fv .dg").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".plan .nv .dg").first()).toHaveCSS("opacity", "0");
});

test("le prix se lit en entier : texte accessible complet, et innerText sans chiffres séparés", async ({ page }) => {
  await page.goto("/");
  await page.locator("#plans").scrollIntoViewIfNeeded();
  const prix = page.locator(".plan .price").first();
  await expect(prix).toHaveAttribute("aria-label", "45 CHF par mois, prix fondateur à vie");
  await expect.poll(() => prix.evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim())).toBe("45 CHF par mois");
  await page.getByRole("button", { name: "Prix normal" }).click();
  await expect(prix).toHaveAttribute("aria-label", "90 CHF par mois");
  await expect.poll(() => prix.evaluate((e) => (e as HTMLElement).innerText.replace(/\s+/g, " ").trim())).toBe("90 CHF par mois");
});

test("l'offre fondatrice se dit d'une seule façon, et l'essai est annoncé", async ({ page }) => {
  await page.goto("/");
  const phrase = "Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 5 places fondatrices.";
  await expect(page.locator(".found")).toContainText(phrase);
  await expect(page.locator(".found")).toContainText("Pour les caves suivantes : 30 jours d'essai, sans carte.");
  await expect(page.locator(".final .note")).toContainText(phrase);
});

test("robots.txt et sitemap.xml existent", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const texte = await robots.text();
  for (const chemin of ["/cave/", "/api/", "/v/", "/connexion"]) expect(texte).toContain(`Disallow: ${chemin}`);
  expect(texte).toContain("Allow: /");
  expect(texte).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);
  const plan = await request.get("/sitemap.xml");
  expect(plan.status()).toBe(200);
  expect(await plan.text()).toMatch(/<loc>https?:\/\/[^<]+\/<\/loc>/);
});

test("les métadonnées de partage sont dans la page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "website");
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "EnCave");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/vitrine\/og-encave\.jpg$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /^https?:\/\/[^/]+\/?$/);
});

test("au téléphone, l'e-mail et la réponse de l'assistant sont écrits en entier dès l'arrivée", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.__vitrineAnimee === true);
  await page.locator("#assistant").scrollIntoViewIfNeeded();
  const etat = await page.evaluate(() => ({
    mail: document.querySelector("#mail-de")!.textContent,
    reponse: document.querySelector("#reply-de")!.textContent,
    opaciteReponse: getComputedStyle(document.querySelector("#reply")!).opacity,
    typant: document.querySelectorAll("#mails .ty .to").length,
  }));
  expect(etat.mail).toContain("Haben Sie noch Platz?");
  expect(etat.reponse).toContain("Sie können direkt hier buchen:");
  expect(etat.opaciteReponse).toBe("1");
  expect(etat.typant).toBe(0);
});

test.describe("ordinateur", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("la réponse de l'assistant est prête en moins de 3 secondes, et ne disparaît jamais", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__vitrineAnimee === true);
    await page.locator("#mails").scrollIntoViewIfNeeded();
    // Pendant toute la boucle, le bloc de la réponse garde son opacité pleine.
    const opacites: string[] = [];
    for (let i = 0; i < 14; i++) {
      opacites.push(await page.evaluate(() => `${getComputedStyle(document.querySelector("#mails")!).opacity}/${getComputedStyle(document.querySelector("#reply")!).opacity}`));
      await page.waitForTimeout(700);
      if (i === 5) {
        await expect(page.locator("#reply-de")).toContainText("Sie können direkt hier buchen:");
        await expect(page.locator("#reply-de .tf")).toHaveText("");
      }
    }
    expect([...new Set(opacites)]).toEqual(["1/1"]);
  });

  test("les écrans du téléphone des étapes n'ont jamais une traduction vide au repos", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => window.__vitrineAnimee === true);
    await page.locator("#comment .step").nth(1).scrollIntoViewIfNeeded();
    await page.waitForTimeout(3500);
    await expect(page.locator(".scr-b .ty").first()).toContainText("Weinprobe mit 3 Weinen, 25 Franken, 1 Stunde");
    await expect(page.locator(".scr-b .ty").nth(1)).toContainText("Tasting of 3 wines, 25 francs, 1 hour");
  });
});

test.describe("alignement des cartes sur ordinateur (Sam, 28.12.2026)", () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });

  test("forfaits et étapes ont le même haut et la même hauteur, le message et sa réponse les mêmes bords", async ({ page }) => {
    await page.goto("/");
    for (const [cartes, bords] of [
      [".plan .shell", ["top", "bottom", "width"]],
      [".plan .price", ["top"]],
      [".way .shell", ["top", "bottom", "width"]],
      [".bento .shell:not(.large)", ["top", "bottom", "width"]],
      [".bento .shell:not(.large) .vignette", ["bottom", "width"]],
      [".mails .nshell", ["left", "right"]],
    ] as const) {
      const ecarts = await page.locator(cartes).evaluateAll((els, noms) => {
        const r = els.map((e) => e.getBoundingClientRect());
        return noms.map((n) => Math.round(Math.max(...r.map((x) => x[n])) - Math.min(...r.map((x) => x[n]))));
      }, [...bords]);
      expect(ecarts, cartes).toEqual(bords.map(() => 0));
    }
  });
});

for (const width of [320, 360, 390]) {
  test.describe(`en-têtes de l'assistant à ${width} px`, () => {
    test.use({ viewport: { width, height: 700 }, reducedMotion: "reduce" });

    test("l'étiquette ne touche jamais le nom ni l'objet", async ({ page }) => {
      await page.goto("/");
      const chocs = await page.locator(".mails .mh").evaluateAll((entetes) =>
        entetes.map((e) => {
          const etiquette = e.querySelector(".tag")!.getBoundingClientRect();
          return [...e.querySelectorAll(".v-who, .sb")].some((t) => {
            const texte = document.createRange();
            texte.selectNodeContents(t);
            return [...texte.getClientRects()].some((r) => r.right > etiquette.left && r.left < etiquette.right && r.bottom > etiquette.top && r.top < etiquette.bottom);
          });
        }),
      );
      expect(chocs).toEqual([false, false]);
    });
  });
}

test.describe("thème sombre", () => {
  test.use({ colorScheme: "dark", reducedMotion: "reduce" });

  test("l'e-mail reçu par le vigneron reste écrit en foncé sur clair", async ({ page }) => {
    await page.goto("/");
    const couleurs = await page.locator(".notif, .notif b").evaluateAll((els) => els.map((e) => getComputedStyle(e).color));
    expect([...new Set(couleurs)]).toEqual(["rgb(27, 23, 21)"]);
  });
});

test("la FAQ s'ouvre au toucher", async ({ page }) => {
  await page.goto("/");
  const question = page.getByText("Y a-t-il une commission ?");
  await question.scrollIntoViewIfNeeded();
  const reponse = page.getByText("Vous payez un forfait par mois.");
  await expect(reponse).toBeHidden();
  await question.click();
  await expect(reponse).toBeVisible();
});

test("aucune requête vers Google Fonts ni jsdelivr", async ({ page }) => {
  const externes: string[] = [];
  page.on("request", (r) => {
    if (/googleapis|gstatic|jsdelivr/.test(r.url())) externes.push(r.url());
  });
  await page.goto("/");
  await descendre(page);
  await page.waitForLoadState("networkidle");
  expect(externes).toEqual([]);
});

/** Les adresses des scripts chargés par une page, et si l'un d'eux contient GSAP. */
async function chargeGsap(page: Page, chemin: string): Promise<boolean> {
  const corps: Promise<string>[] = [];
  page.on("response", (r) => {
    if (r.request().resourceType() === "script") corps.push(r.text().catch(() => ""));
  });
  await page.goto(chemin);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(500);
  return (await Promise.all(corps)).some((t) => /gsap/i.test(t));
}

test("GSAP est chargé par « / » et pas par /connexion", async ({ browser }) => {
  const contexte = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const accueil = await contexte.newPage();
  expect(await chargeGsap(accueil, "/"), "« / » charge GSAP").toBe(true);
  const connexion = await contexte.newPage();
  expect(await chargeGsap(connexion, "/connexion"), "/connexion charge GSAP").toBe(false);
  await contexte.close();
});

test.describe("mouvement réduit", () => {
  test.use({ reducedMotion: "reduce" });

  test("tout est visible et rien ne bouge", async ({ page }) => {
    await page.goto("/");
    await descendre(page);
    await page.waitForTimeout(400);
    const etat = await page.evaluate(() => ({
      armee: document.querySelector(".vitrine")!.classList.contains("js-anim"),
      animations: document.getAnimations().length,
      cachesRv: [...document.querySelectorAll<HTMLElement>(".rv, .hero .stg")].filter((e) => getComputedStyle(e).opacity !== "1").length,
      titresCaches: [...document.querySelectorAll<HTMLElement>("[data-split]")].filter((e) => getComputedStyle(e).visibility !== "visible").length,
      transformes: [...document.querySelectorAll<HTMLElement>(".rv, .hero .stg, .hero .ph")].filter((e) => e.style.transform !== "").length,
    }));
    expect(etat).toEqual({ armee: false, animations: 0, cachesRv: 0, titresCaches: 0, transformes: 0 });
    await expect(page.locator(".plan .nv")).toHaveText(["90", "190", "390"]);
  });
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("la page reste lisible : titre, prix et questions", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".plan .fv")).toHaveText(["45", "95", "195"]);
    await expect(page.locator(".plan .fv").first()).toBeVisible();
    await expect(page.locator(".plan .nv").first()).toBeHidden();
    await expect(page.locator("#plans")).toHaveAttribute("data-mode", "founder");
    await expect(page.getByText("Y a-t-il une commission ?")).toBeVisible();
    const caches = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".rv, .hero .stg, [data-split]")].filter((e) => getComputedStyle(e).opacity !== "1" || getComputedStyle(e).visibility !== "visible").length);
    expect(caches).toBe(0);
  });
});

test("« Voir une démo » mène au film ; au téléphone, seul le format portrait est montré et démarre seul, sans le son", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("link", { name: "Voir une démo" });
  await expect(demo).toBeInViewport();
  await demo.click();
  await page.waitForURL(/\/demo$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("EnCave en une minute.");
  await expect(page.locator("video.pdemo-portrait")).toBeVisible();
  await expect(page.locator("video.pdemo-paysage")).toBeHidden();
  await verifierLargeur(page);
  // Le film visible démarre seul, sans le son ; l'autre format ne télécharge rien.
  await expect(page.getByRole("button", { name: "Activer le son" })).toBeVisible();
  const lecture = await page.evaluate(() => [...document.querySelectorAll("video")].map((v) => ({ muet: v.muted, charge: v.readyState > 0 })));
  expect(lecture[0]).toEqual({ muet: true, charge: false });
  await expect(page.getByRole("link", { name: /Essayer vous-même/ })).toHaveCount(0);
});

for (const [lien, adresse, titre] of [
  ["Conditions d'utilisation", "/conditions", "Conditions d'utilisation"],
  ["Confidentialité", "/confidentialite", "Politique de confidentialité"],
]) {
  test(`« ${lien} » s'ouvre depuis le pied de page et ramène à l'accueil`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: lien }).click();
    await expect(page).toHaveURL(new RegExp(`${adresse}$`));
    await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
    await page.getByRole("link", { name: "Accueil", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  // Ouverte directement : en venant de la vitrine, les règles de celle-ci laissent défiler la page et cachent le défaut.
  test(`${adresse} défile jusqu'en bas sur un petit écran`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 420 });
    await page.goto(adresse);
    await page.locator(".texte-legal").hover();
    await page.mouse.wheel(0, 10_000);
    await expect(page.locator(".texte-legal > :last-child")).toBeInViewport({ ratio: 1 });
  });
}
