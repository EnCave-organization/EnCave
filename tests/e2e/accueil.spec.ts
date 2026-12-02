import { expect, test } from "@playwright/test";

test("la page d'accueil affiche EnCave au centre de l'écran", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("EnCave");
  const titre = page.getByRole("heading", { level: 1, name: "EnCave" });
  await expect(titre).toBeVisible();

  const boite = await titre.boundingBox();
  const ecran = page.viewportSize();
  expect(boite && ecran).toBeTruthy();
  const centreX = boite!.x + boite!.width / 2;
  const centreY = boite!.y + boite!.height / 2;
  expect(Math.abs(centreX - ecran!.width / 2)).toBeLessThan(2);
  expect(Math.abs(centreY - ecran!.height / 2)).toBeLessThan(2);

  // Pas de défilement horizontal sur téléphone.
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(ecran!.width);
});
