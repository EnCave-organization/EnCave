import { expect, test } from "@playwright/test";

// E8 : la cave voit et choisit son acompte dès la création. Le champ dépend d'un sélecteur CSS : seul un navigateur le prouve.
test("création d'une offre : « Acompte (%) » suit le choix « Acompte en ligne »", async ({ page }) => {
  await page.goto("/cave/trois-murets/offres/nouvelle");
  await page.getByLabel("Titre", { exact: true }).fill("Offre avec acompte");
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Continuer" }).click();
  const acompte = page.getByLabel("Acompte (%)");
  await expect(acompte).toBeHidden();
  await page.getByText("Acompte en ligne", { exact: true }).click();
  await expect(acompte).toBeVisible();
  await page.getByText("Paiement sur place", { exact: true }).click();
  await expect(acompte).toBeHidden();
});
