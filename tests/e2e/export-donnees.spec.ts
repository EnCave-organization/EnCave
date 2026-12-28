import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { seConnecter } from "./aide-connexion";

// Section 12 — Le propriétaire télécharge ses données depuis « Mon compte », à 390 px.
const COMPTE = "/cave/trois-murets/compte";

test("le propriétaire télécharge ses offres, ses réservations et ses visiteurs", async ({ page }) => {
  await page.goto(COMPTE);
  await expect(page.getByRole("heading", { name: "Mes données" })).toBeVisible();
  for (const [nom, fichier, entete] of [
    ["Télécharger mes offres", "offres", "Offre;Description;Type;"],
    ["Télécharger mes réservations", "reservations", "N°;Date;Heure;Offre;"],
    ["Télécharger mes visiteurs", "visiteurs", "Nom;E-mail;Téléphone;"],
  ]) {
    const lien = page.getByRole("link", { name: nom });
    expect((await lien.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    const [telechargement] = await Promise.all([page.waitForEvent("download"), lien.click()]);
    expect(telechargement.suggestedFilename()).toMatch(new RegExp(`^encave-trois-murets-${fichier}-\\d{4}-\\d{2}-\\d{2}\\.csv$`));
    const csv = await readFile(await telechargement.path(), "utf8");
    expect(csv.startsWith(`\uFEFF${entete}`)).toBe(true);
    expect(csv.split("\r\n").length).toBeGreaterThan(2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test.describe("les autres rôles", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  for (const email of ["pierre@trois-murets.example", "lea@trois-murets.example"]) {
    test(`${email} ne voit pas la carte et n'obtient pas le fichier`, async ({ page }) => {
      await seConnecter(page, email);
      await page.goto(COMPTE);
      await expect(page.getByRole("heading", { name: "Mon compte" })).toBeVisible();
      await expect(page.getByText("Mes données")).toHaveCount(0);
      expect((await page.request.get(`${COMPTE}/export?fichier=visiteurs`)).status()).toBe(403);
    });
  }
});
