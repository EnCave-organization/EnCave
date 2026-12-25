import { expect, test } from "@playwright/test";

const CAVE = "/cave/trois-murets";

// PR E de mvp-suite : une cave ne voit que ce qui marche chez elle. Ici la démonstration, qui encaisse en simulation.
test("au téléphone, chaque entrée de « Plus » ouvre un écran", async ({ page }) => {
  await page.goto(`${CAVE}/plus`);
  const entrees = page.locator("#main li.tr a");
  await expect(entrees.first()).toBeVisible();
  const adresses = await entrees.evaluateAll((l) => l.map((a) => a.getAttribute("href")!));
  expect(adresses).toContain(`${CAVE}/paiements`);
  for (const adresse of adresses) {
    await page.goto(`${CAVE}/plus`);
    await page.locator(`#main li.tr a[href="${adresse}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${adresse}$`));
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    await expect(page.getByText(/introuvable/i)).toHaveCount(0);
    await expect(page.getByText("Cet écran n'a pas pu s'afficher")).toHaveCount(0);
  }
});
