import { expect, test } from "@playwright/test";

test("la landing s'affiche à « / » sans défilement horizontal", async ({ page }) => {
  const reponse = await page.goto("/");
  expect(reponse?.status()).toBe(200);
  await expect(page).toHaveTitle("EnCave, les réservations de votre cave");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const ecran = page.viewportSize()!;
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(ecran.width);
});
