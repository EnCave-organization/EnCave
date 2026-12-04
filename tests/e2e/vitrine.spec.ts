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

const largeurPage = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

test("la page répond 200 et son titre de niveau 1 est visible", async ({ page }) => {
  const reponse = await page.goto("/");
  expect(reponse?.status()).toBe(200);
  await expect(page).toHaveTitle("EnCave, les réservations de votre cave");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Vos dégustations se remplissent pendant que vous êtes à la vigne.");
});

test("aucun défilement horizontal, en haut comme en bas", async ({ page }) => {
  await page.goto("/");
  const ecran = page.viewportSize()!;
  expect(await largeurPage(page)).toBeLessThanOrEqual(ecran.width);
  await descendre(page);
  expect(await largeurPage(page)).toBeLessThanOrEqual(ecran.width);
});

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

test("« Ouvrir ma cave » mène à /connexion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Ouvrir ma cave" }).first().click();
  await expect(page).toHaveURL(/\/connexion$/);
});

test("la démo mène à la page de réservation de la cave fictive", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("link", { name: "Essayer la démo" });
  await expect(demo).toHaveAttribute("href", "/r/trois-murets");
  await demo.scrollIntoViewIfNeeded();
  await demo.click();
  await expect(page).toHaveURL(/\/r\/trois-murets$/);
  await expect(page.locator("body")).not.toContainText("Page introuvable");
});

test("« Déjà client ? Se connecter » mène à /connexion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Déjà client ? Se connecter" }).click();
  await expect(page).toHaveURL(/\/connexion$/);
});

test("l'interrupteur passe de 90, 190, 390 à 45, 95, 195 et revient", async ({ page }) => {
  await page.goto("/");
  const fondateur = page.getByRole("button", { name: "Prix fondateur" });
  const normal = page.getByRole("button", { name: "Prix normal" });
  await fondateur.scrollIntoViewIfNeeded();
  await expect(normal).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".plan .nv")).toHaveText(["90", "190", "390"]);

  await fondateur.click();
  await expect(fondateur).toHaveAttribute("aria-pressed", "true");
  await expect(normal).toHaveAttribute("aria-pressed", "false");
  // Les chiffres roulent (moins d'une seconde) ; le prix fondateur finit visible, le normal masqué.
  await expect(page.locator(".plan .fv")).toHaveText(["45", "95", "195"]);
  await expect(page.locator(".plan .fv .dg").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".plan .nv .dg").first()).toHaveCSS("opacity", "0");

  await normal.click();
  await expect(normal).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".plan .nv .dg").first()).toHaveCSS("opacity", "1");
  await expect(page.locator(".plan .fv .dg").first()).toHaveCSS("opacity", "0");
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
    await expect(page.locator(".plan .nv")).toHaveText(["90", "190", "390"]);
    await expect(page.locator(".plan .nv").first()).toBeVisible();
    await expect(page.locator(".plan .fv").first()).toBeHidden();
    await expect(page.getByText("Y a-t-il une commission ?")).toBeVisible();
    const caches = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>(".rv, .hero .stg, [data-split]")].filter((e) => getComputedStyle(e).opacity !== "1" || getComputedStyle(e).visibility !== "visible").length);
    expect(caches).toBe(0);
  });
});
