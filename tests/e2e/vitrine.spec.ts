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
  await expect(page).toHaveTitle("EnCave · L'assistant IA des caves du Valais");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Toi à la vigne, ton agent au bureau.");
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

test("« Essayer gratuitement » mène à l'offre, puis à l'inscription en libre-service (D-099)", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Essayer gratuitement" }).click();
  const ouvrir = page.getByRole("link", { name: "Ouvrir ma cave gratuitement" });
  await expect(page.getByRole("heading", { name: "Les cinq premières caves commencent gratuitement." })).toBeInViewport();
  await ouvrir.click();
  await expect(page).toHaveURL(/\/inscription$/);
});

test("l'exemple du premier écran avance seul, puis reste où la personne l'a mis", async ({ page }) => {
  await page.goto("/");
  const etapes = page.getByRole("group", { name: "Voir l’exemple en trois étapes" }).getByRole("button");
  await expect(etapes.nth(1)).toHaveAttribute("aria-pressed", "true", { timeout: 9000 });
  await etapes.nth(2).click();
  await page.waitForTimeout(4600);
  await expect(etapes.nth(2)).toHaveAttribute("aria-pressed", "true");
});

test("les curseurs changent le temps de bureau, au clavier aussi", async ({ page }) => {
  await page.goto("/");
  const messages = page.getByLabel("Messages reçus par semaine");
  await expect(page.locator(".total strong")).toHaveText(/8\s*h\s*30/);
  await messages.focus();
  await page.keyboard.press("Home");
  await expect(page.locator(".total strong")).toHaveText(/4\s*h\s*30/);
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

test.describe("alignement des cartes sur ordinateur (Sam, 28.12.2026)", () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" });

  test("les cartes d'une même rangée ont le même haut et la même hauteur, leurs encadrés aussi", async ({ page }) => {
    await page.goto("/");
    for (const [cartes, bords] of [
      [".ecrans .fond", ["top", "bottom", "width"]],
      [".ecrans h3", ["top"]],
      [".aussi li", ["top"]],
      [".v-offre > div", ["top", "bottom", "width"]],
    ] as const) {
      const ecarts = await page.locator(cartes).evaluateAll((els, noms) => {
        const r = els.map((e) => e.getBoundingClientRect());
        return noms.map((n) => Math.round(Math.max(...r.map((x) => x[n])) - Math.min(...r.map((x) => x[n]))));
      }, [...bords]);
      expect(ecarts, cartes).toEqual(bords.map(() => 0));
    }
  });
});

test("la FAQ s'ouvre au toucher", async ({ page }) => {
  await page.goto("/");
  const question = page.getByText("Et si l’IA se trompe");
  await question.scrollIntoViewIfNeeded();
  const reponse = page.getByText("Tu relis avant que ça parte, sauf");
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
    await expect(page.locator(".montant strong")).toBeVisible();
    // L'exemple du premier écran change d'étape toutes les 4,2 s : ici, il ne bouge pas.
    await page.waitForTimeout(4600);
    await expect(page.locator(".v-etapes button").first()).toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("sans JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("la page reste lisible : titre, prix et questions", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator(".montant strong")).toBeVisible();
    await expect(page.locator(".hero .v-ecran img")).toBeVisible();
    await expect(page.getByText("Et si l’IA se trompe")).toBeVisible();
    const caches = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".rv, .hero .stg, [data-split]")].filter((e) => getComputedStyle(e).opacity !== "1" || getComputedStyle(e).visibility !== "visible").length);
    expect(caches).toBe(0);
  });
});

test("le film de /demo : au téléphone, seul le format portrait est montré et démarre seul, sans le son", async ({ page }) => {
  await page.goto("/demo");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("EnCave en une minute.");
  await expect(page.locator("video.pdemo-portrait")).toBeVisible();
  await expect(page.locator("video.pdemo-paysage")).toBeHidden();
  await verifierLargeur(page);
  // Le film visible démarre seul, sans le son ; l'autre format ne télécharge rien.
  await expect(page.getByRole("button", { name: "Activer le son" })).toBeVisible();
  const lecture = await page.evaluate(() => [...document.querySelectorAll("video")].map((v) => ({ muet: v.muted, charge: v.readyState > 0 })));
  expect(lecture[0]).toEqual({ muet: true, charge: false });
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

test("sur un réseau lent, l'arrivée sur /#prix ne ramène pas une personne qui a déjà défilé", async ({ page }) => {
  await page.route(/\.woff2/, async (route) => {
    await new Promise((r) => setTimeout(r, 5000));
    await route.continue();
  });
  await page.goto("/#prix", { waitUntil: "commit" });
  await expect(page.locator(".vitrine.js-anim")).toBeAttached();
  // Le défilement doux vers l'ancre est fini quand la section touche le haut de l'écran.
  await expect.poll(() => page.evaluate(() => Math.round(document.getElementById("prix")!.getBoundingClientRect().top))).toBeLessThan(120);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.fonts.status)).toBe("loading");
  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, -3000);
  await expect(page.locator("#prix")).not.toBeInViewport();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(500);
  await expect(page.locator("#prix")).not.toBeInViewport();
});
