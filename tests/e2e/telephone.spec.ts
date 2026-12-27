import { expect, test, type Page } from "@playwright/test";
import { jourOuvert } from "./aide-offre";

const cave = "/cave/trois-murets";

async function verifier(page: Page, selecteur: string) {
  expect(page.viewportSize()?.width).toBe(390);
  expect(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".main,.filters .chips,.creneaux-saisie")]
    .every((el) => el.scrollWidth <= el.clientWidth))).toBe(true);
  const cibles = page.locator(selecteur);
  await expect(cibles.first()).toBeVisible();
  for (const cible of await cibles.all()) {
    const taille = await cible.boundingBox();
    // Le navigateur rend des fractions de pixel (43,99997 pour 44) : on arrondit au centième avant de comparer.
    expect(Math.round((taille?.width ?? 0) * 100) / 100, selecteur).toBeGreaterThanOrEqual(44);
    expect(Math.round((taille?.height ?? 0) * 100) / 100, selecteur).toBeGreaterThanOrEqual(44);
  }
}

test("créneaux au pouce et dernière ligne au-dessus des actions", async ({ page }) => {
  await page.goto(cave + "/offres/nouvelle");
  await verifier(page, ".backlink");
  const suite = page.getByRole("button", { name: "Continuer" });
  await page.getByLabel("Titre", { exact: true }).fill("Visite");
  await suite.click();
  await expect(page.getByRole("heading", { name: "Le déroulement" })).toBeVisible();
  await suite.click();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("20");
  await suite.click();
  const heure = page.getByLabel("Heure à ajouter");
  await heure.fill("14:00");
  await heure.blur();
  await expect(page.locator(".cr-jour")).toHaveCount(7);
  await verifier(page, ".cr-jour,.creneaux-saisie .ec-seg label");
  const lignes = await page.locator(".creneaux-saisie .ec-seg label").evaluateAll(els => els.map(el => el.getBoundingClientRect().top));
  expect(new Set(lignes).size).toBe(3);
  await page.locator(".main").evaluate(el => el.scrollTo({ top: el.scrollHeight, behavior: "instant" }));
  await expect.poll(async () => {
    const carte = (await page.locator(".etape:visible").boundingBox())!;
    const ecart = (await page.locator(".savebar").boundingBox())!.y - carte.y - carte.height;
    return Math.round(ecart * 100) / 100;
  }).toBeGreaterThanOrEqual(16);
});

test("filtres, limites et compteurs de la visite", async ({ page }) => {
  await page.goto(cave + "/reservations");
  await verifier(page, ".filters .chips a");
  await page.getByRole("link", { name: "Nouvelle réservation" }).click();
  await expect(page.getByLabel("Combien (adultes)")).toBeVisible();
  const formulaire = page.getByRole("form", { name: "Nouvelle réservation" });
  const visite = "Visite des vignes en terrasses";
  if (await formulaire.locator("select").count()) {
    await formulaire.getByRole("combobox", { name: "Offre", exact: true }).selectOption({ label: visite });
  } else {
    await formulaire.locator("label.ec-chip").filter({ hasText: visite }).click();
  }
  await expect(page.getByText("4 à 10 personnes")).toBeVisible();
  await expect(page.getByLabel("Combien (adultes)")).toHaveValue("4");
  await verifier(page, ".ec-stepper button,.ec-stepper input");
});

test("jours et créneaux de la semaine", async ({ page }) => {
  await page.goto(cave + "/agenda?v=semaine&d=" + jourOuvert(14));
  await verifier(page, ".ag-day h3 a");
  await verifier(page, ".ag-slot-lien");
});

test("présence passée à corriger", async ({ page }) => {
  await page.goto(cave + "/reservations?f=passees");
  await page.getByRole("link", { name: "James Carter" }).last().click();
  await verifier(page, ".acts summary");
  await page.getByText("Corriger la présence").click();
  await verifier(page, ".acts details button");
});

for (const [lang, titre, option] of [["de", "Degustation der einheimischen", "Walliser Plättli"], ["en", "Tasting of native", "Valais platter"]]) {
  test("calendrier, mentions et options en " + lang, async ({ page }) => {
    await page.goto("/r/trois-murets?lang=" + lang);
    await expect(page.locator(".hp-adresse small")).toHaveCount(0);
    await page.locator(".mod-offer").filter({ hasText: titre }).click();
    await verifier(page, ".mod-by a");
    await expect(page.locator(".hp-adresse")).toContainText(lang === "de" ? "Im Weinkeller" : "In the cellar");
    await expect(page.locator(".hp-adresse small")).toHaveCount(0);
    const ferme = page.locator(".mod-cal-g .mod-day.is-off").first();
    // Un jour grisé s'explique sous le calendrier ; la marque « complet » n'y est que si le mois en montre un.
    await expect(page.locator(".mod-legende")).toContainText(lang === "de" ? "Nicht buchbar" : "Not bookable");
    await expect(page.locator(".mod-legende .is-full")).toHaveCount(Math.min(1, await page.locator(".mod-cal-g .is-full").count()));
    await expect(ferme).toHaveAttribute("aria-hidden", "true");
    await expect(ferme).not.toHaveAttribute("role", "link");
    await expect(ferme).toHaveCSS("text-decoration-line", "none");
    await expect(ferme).toHaveCSS("opacity", "1");
    await expect(ferme).toHaveCSS("font-weight", "400");
    const contraste = await ferme.evaluate((el) => {
      const luminance = (rgb: string) => {
        const [r, g, b] = rgb.match(/\d+/g)!.map((n) => Number(n) / 255)
          .map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const texte = luminance(getComputedStyle(el).color);
      const fond = luminance(getComputedStyle(el.closest(".mod--in")!).backgroundColor);
      return (Math.max(texte, fond) + 0.05) / (Math.min(texte, fond) + 0.05);
    });
    expect(contraste).toBeGreaterThanOrEqual(4.5);
    await page.locator("a.mod-time").first().click();
    await expect(page.getByText(option, { exact: true })).toBeVisible();
    await verifier(page, ".mod-by a");
  });
}
