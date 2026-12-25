import { expect, test } from "@playwright/test";

// Pilote, point 5 : « Un souci ? ». Le contact vient de la configuration du serveur. Sans elle (CI), rien ne doit paraître.
// Pour jouer le second parcours, donne NEXT_PUBLIC_CONTACT_EMAIL au serveur et à Playwright, et de faux ENCAVE_AIDE_TELEPHONE et ENCAVE_AIDE_WHATSAPP au serveur. La démo ne montre jamais de numéro.
const CAVE = "/cave/trois-murets";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

test("sans contact configuré : pas de lien, et la page n'existe pas", async ({ page }) => {
  test.skip(!!EMAIL, "un contact est configuré");
  await page.goto(`${CAVE}/plus`);
  await expect(page.getByRole("link", { name: "Mon compte", exact: true })).toBeVisible();
  await expect(page.getByText("Un souci ?")).toHaveCount(0);
  await page.goto(`${CAVE}/aide`);
  await expect(page.getByText(/introuvable/i).first()).toBeVisible();
});

test("avec un contact : « Plus », « Un souci ? », puis un bouton qui écrit, sans numéro", async ({ page }) => {
  test.skip(!EMAIL, "aucun contact configuré");
  await page.goto(`${CAVE}/plus`);
  const lien = page.locator("#main").getByRole("link", { name: "Un souci ?" });
  await expect(lien).toBeVisible();
  expect((await page.locator("li.tr", { hasText: "Un souci ?" }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await lien.click();
  await expect(page.getByRole("heading", { level: 1, name: "Un souci ?" })).toBeVisible();
  const ecrire = page.getByRole("link", { name: `Écrire à ${EMAIL}` });
  await expect(ecrire).toHaveAttribute("href", `mailto:${EMAIL}`);
  await expect(page.locator('a[href^="tel:"], a[href*="wa.me"]')).toHaveCount(0);
  expect((await ecrire.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${CAVE}/aujourdhui`);
  await page.getByRole("navigation", { name: "Assistant et réglages" }).getByRole("link", { name: "Un souci ?" }).click();
  await expect(ecrire).toBeVisible();
});
