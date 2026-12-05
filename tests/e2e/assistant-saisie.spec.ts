import { expect, test } from "@playwright/test";

// Zone de saisie de l'assistant, à 390 px : on comprend « Parler » et « Envoyer », et l'îlot reste au-dessus de la barre du bas.
const CAVE = "/cave/trois-murets";

test("la zone de saisie de l'assistant se lit et ne passe pas sous la barre du bas", async ({ page }) => {
  await page.goto(`${CAVE}/assistant`);
  const champ = page.getByLabel("Message à l'assistant");
  const envoyer = page.getByRole("button", { name: "Envoyer", exact: true });
  await expect(page.getByRole("button", { name: "Parler" })).toBeVisible();
  await expect(envoyer).toBeDisabled();
  await champ.fill("Qui vient demain ?");
  await expect(envoyer).toBeEnabled();

  const ilot = (await page.locator(".chat-compose").boundingBox())!;
  const barre = (await page.locator(".ec-tabbar").boundingBox())!;
  expect(ilot.y + ilot.height).toBeLessThanOrEqual(barre.y);

  await envoyer.click();
  await expect(page.locator(".chat-ai").nth(1)).toBeVisible();
  await expect(champ).toHaveValue("");
});
