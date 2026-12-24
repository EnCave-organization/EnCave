import { expect, test, type Page } from "@playwright/test";

const cave = "/cave/trois-murets";
async function verifier(page: Page, blocs: string, cibles: string) {
  await expect(page.locator(blocs).first()).toBeVisible();
  await expect.poll(() => page.locator(blocs).evaluateAll(els => els.flatMap(el => [el, ...el.querySelectorAll("*")])
    .filter(el => el.getClientRects().length && !el.closest(".mod-piege,[hidden],details:not([open]) > :not(summary)"))
    .filter(el => {
      const { left, right } = el.getBoundingClientRect();
      return left < -0.005 || right > innerWidth + 0.005;
    }).map(el => el.outerHTML.slice(0, 100)))).toEqual([]);
  const tailles = await page.locator(cibles).evaluateAll(els => els.filter(el => el.getClientRects().length).map(el => {
    const { width, height } = el.getBoundingClientRect();
    return Math.round(Math.min(width, height) * 100) / 100;
  }));
  expect(tailles.length).toBeGreaterThan(0);
  expect(Math.min(...tailles)).toBeGreaterThanOrEqual(44);
}

for (const width of [390, 1440]) {
  test.describe(`Pilote à ${width} px`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, reducedMotion: "reduce" });

    test("la journée et les tâches", async ({ page }) => {
      await page.goto(cave + "/aujourdhui");
      await verifier(page, ".head,.journee", ".head .acts a,.journee summary.lnk");
      const liste = await page.locator("#liste-du-jour").boundingBox();
      const taches = await page.locator("#a-faire").boundingBox();
      if (liste && taches) expect(width === 390 ? liste.y < taches.y : liste.x < taches.x).toBe(true);
      if (!liste) await expect(page.locator(".sum")).toContainText("Cave fermée");
      expect(await page.locator(".todo-row:visible").count()).toBeLessThanOrEqual(3);
    });

    test("les réglages et TWINT", async ({ page }) => {
      await page.goto(cave + "/reglages/site");
      if (width === 390) {
        const choix = page.getByRole("button", { name: "Réglages : Module du site" });
        await verifier(page, ".reglages-choix", ".reglages-choix");
        await choix.press("Enter");
        await verifier(page, "dialog", "dialog a,dialog button");
        await expect(page.locator('dialog [aria-current="page"]')).toHaveText("Module du site");
        await page.keyboard.press("Tab");
        await expect(page.locator("dialog a").first()).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(choix).toBeFocused();
        await choix.click();
        await page.getByRole("dialog").getByText("Paiement").click();
      } else await page.locator(".reglages-onglets").getByText("Paiement").click();
      await expect(page.locator(".etat-twint")).toBeVisible();
      await verifier(page, ".etat-twint", ".etat-twint a, #mentions button");
    });

    test("le détail, les horaires et le coût de la visite", async ({ page }) => {
      await page.goto("/r/trois-murets?lang=fr");
      await page.locator(".mod-offer").filter({ hasText: "Dégustation des cépages" }).click();
      const detail = page.getByText("Voir le détail de la visite");
      await detail.click();
      await expect(page.locator(".mod-detail p").first()).toBeVisible();
      await detail.click();
      await page.locator("a.mod-day:not(.is-full)").last().click();
      await expect(page.locator(".mod-times")).toBeInViewport({ ratio: 1 });
      await verifier(page, ".mod-body", ".mod-detail summary,a.mod-time");
      await page.locator("a.mod-time").first().click();
      const bilan = page.locator(".mod-bilan");
      await expect(bilan).toContainText("50 CHF");
      await page.locator("#champ-a + button").click();
      await expect(bilan).toContainText("75 CHF");
      const option = page.locator('input[name^="o_"]').first();
      await option.fill("5");
      await expect(option).toHaveValue("3");
      await page.locator("#champ-a").fill("2");
      await expect(option).toHaveValue("2");
      await expect(bilan).toContainText("86 CHF");
      await option.fill("0");
      await page.locator("#champ-a").fill("8");
      await page.locator("#champ-e").fill("5");
      await expect(bilan.locator(".mod-total b")).toHaveText("—");
      await expect(bilan).not.toContainText("CHF");
      await page.locator("#champ-e").fill("0");
      await page.locator("#champ-a").fill("3");
      for (const etape of [3, 4]) {
        await verifier(page, ".mod-body", ".mod-btn,.mod-pas");
        const rect = (await bilan.boundingBox())!;
        const form = (await page.locator(".mod-form").boundingBox())!;
        if (width === 1440) {
          expect(rect.width).toBeGreaterThanOrEqual(320);
          expect(rect.width).toBeLessThanOrEqual(360);
          expect(rect.x).toBeGreaterThan(form.x + form.width);
        } else expect(rect.y).toBeLessThan(form.y);
        if (etape === 3) {
          await page.locator(".mod-foot button").click();
          // L'étape des coordonnées est affichée (son formulaire porte le jeton) : sans cette attente, la mesure
          // suivante pouvait tomber pendant le changement de page et ne trouver aucun récapitulatif.
          await expect(page.locator('input[name="jeton"]')).toBeAttached();
        }
        await expect(bilan).toContainText("75 CHF");
      }
    });

    test("l’agenda, l’ancienneté et la nouvelle offre", async ({ page }) => {
      await page.goto("/r/trois-murets?lang=fr");
      await page.locator(".mod-offer").filter({ hasText: "Dégustation des cépages" }).click();
      const date = new URL((await page.locator("a.mod-time").first().getAttribute("href"))!, page.url()).searchParams.get("date");
      await page.goto(cave + "/agenda?v=jour&d=" + date);
      await verifier(page, ".ag-daylist", ".ag-ligne .ec-btn");
      await expect(page.locator(".ag-ligne").first()).toHaveCSS("display", width === 390 ? "block" : "grid");
      if (width === 1440) {
        const positions = await page.locator(".ag-ligne .ec-fill").evaluateAll(els => els.map(el => el.getBoundingClientRect().x));
        expect(new Set(positions).size).toBe(1);
      }
      await page.goto(cave + "/demandes");
      await expect(page.locator(".ib-top time").first()).toContainText(/Il y a|Hier|Aujourd’hui/);
      await verifier(page, ".ib-list", ".ib-list summary,.ib-list button");
      await page.goto(cave + "/offres/nouvelle");
      await expect(page.locator(".sum")).toContainText("Non enregistrée");
      await verifier(page, ".head", ".head .acts a");
      await page.getByLabel("Titre", { exact: true }).fill("Visite");
      await page.getByRole("button", { name: "Continuer" }).click();
      await expect(page.getByText("Dicter plutôt")).toHaveCSS("box-shadow", "none");
    });
  });
}

test("les liens restent accessibles avant hydratation puis le sélecteur prend le relais", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let liberer!: () => void;
  const attente = new Promise<void>(resolve => { liberer = resolve; });
  await page.route("**/_next/static/**", async route => {
    if (route.request().resourceType() === "script") await attente;
    await route.continue();
  });
  const liens = page.getByRole("navigation", { name: "Réglages", exact: true });
  const bouton = page.getByRole("button", { name: "Réglages : Module du site" });
  const contenu = page.locator(".reglages-module");
  let avant: number;
  try {
    await page.goto(cave + "/reglages/site", { waitUntil: "commit" });
    await expect(liens).toBeVisible();
    await expect(liens.getByRole("link", { name: "Module du site" })).toHaveAttribute("aria-current", "page");
    const paiement = liens.getByRole("link", { name: "Paiement", exact: true });
    await expect(paiement).toHaveAttribute("href", cave + "/reglages/paiement");
    await paiement.click({ trial: true });
    await expect(bouton).toBeHidden();
    await expect(liens).toHaveCSS("height", "44px");
    await page.evaluate(() => document.fonts.ready.then(() => true));
    avant = (await contenu.boundingBox())!.y;
  } finally {
    liberer();
  }
  await expect(bouton).toBeVisible();
  await expect(liens).toBeHidden();
  expect((await contenu.boundingBox())!.y).toBeCloseTo(avant, 1);
  await bouton.click();
  await page.getByRole("dialog").getByRole("link", { name: "Paiement" }).click();
  await expect(page.getByRole("heading", { name: "Paiement en ligne" })).toBeVisible();
});

test("le titre tapé avant le chargement des scripts survit à l’hydratation", async ({ page }) => {
  let liberer!: () => void;
  const attente = new Promise<void>(resolve => { liberer = resolve; });
  await page.route("**/_next/static/**", async route => {
    if (route.request().resourceType() === "script") await attente;
    await route.continue();
  });
  const titre = page.locator('input[name="titre"]:visible');
  try {
    await page.goto(cave + "/offres/nouvelle", { waitUntil: "commit" });
    await titre.fill("Visite du chai");
  } finally {
    liberer();
  }
  await expect(page.locator("form.offre-etapes:visible")).toHaveAttribute("data-prete", "oui");
  await expect(titre).toHaveValue("Visite du chai");
});

test("retour à la liste puis reprise de l’offre sans confirmation", async ({ page }) => {
  await page.goto(cave + "/offres");
  const nouvelle = page.getByRole("link", { name: "Nouvelle offre" });
  const titre = page.locator('input[name="titre"]:visible');
  await nouvelle.click();
  await expect(page.locator("form.offre-etapes:visible")).toHaveAttribute("data-prete", "oui");
  const continuer = page.getByRole("button", { name: "Continuer" });
  await titre.fill("Dégustation");
  await continuer.click();
  await page.getByLabel("Lieu de rendez-vous", { exact: true }).fill("Au pressoir");
  await continuer.click();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("28");
  await continuer.click();
  const heure = page.getByLabel("Heure à ajouter");
  await heure.fill("10:00");
  await heure.blur();
  await page.getByRole("button", { name: "Lundi 10:00" }).click();
  await continuer.click();
  await page.locator('select[name="delaiMinHeures"]:visible').selectOption("72");
  await continuer.click();
  await page.getByLabel("Titre en allemand", { exact: true }).fill("Weinprobe");
  await page.goBack();
  await expect(nouvelle).toBeVisible();
  await nouvelle.click();
  const reprendre = page.getByRole("button", { name: "Reprendre", exact: true });
  await expect(reprendre).toBeVisible();
  await continuer.click();
  await expect(page.getByText("Ce champ est à remplir.")).toBeVisible();
  await reprendre.click();
  await expect(page.getByLabel("Titre en allemand", { exact: true })).toHaveValue("Weinprobe");
  const formulaire = page.locator("form.offre-etapes:visible");
  for (const [nom, valeur] of Object.entries({
    titre: "Dégustation", lieu: "Au pressoir", prix: "28", delaiMinHeures: "72",
  })) await expect(formulaire.locator(`[name="${nom}"]`)).toHaveValue(valeur);
  await expect(formulaire.locator('[aria-label="Lundi 10:00"]')).toHaveAttribute("aria-pressed", "true");
});
