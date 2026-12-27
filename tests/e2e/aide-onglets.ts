import { expect, type BrowserContext, type Page } from "@playwright/test";

export type FormulaireEssaye = { adresse: string; champ: string; enregistre: string };

/** Le plus ancien des deux onglets n'écrase rien, garde ce qui est tapé et propose de recharger ; l'autre enregistre deux fois de suite. */
export async function deuxOnglets(page: Page, context: BrowserContext, { adresse, champ, enregistre }: FormulaireEssaye) {
  const ancien = await context.newPage();
  for (const p of [page, ancien]) {
    await p.goto(adresse);
    await p.waitForLoadState("networkidle");
  }
  const depart = await page.getByLabel(champ).inputValue();
  const enregistrer = async (p: Page, texte: string) => {
    await p.getByLabel(champ).fill(texte);
    await p.getByRole("button", { name: "Enregistrer", exact: true }).click();
  };
  await enregistrer(page, "Écrit dans le nouvel onglet");
  await expect(page.getByText(enregistre)).toBeVisible();
  await enregistrer(ancien, "Écrit dans le vieil onglet");
  await expect(ancien.getByText("Pas enregistré")).toBeInViewport();
  await expect(ancien.getByLabel(champ)).toHaveValue("Écrit dans le vieil onglet");
  await ancien.getByRole("link", { name: "Recharger la page" }).click();
  await expect(ancien.getByLabel(champ)).toHaveValue("Écrit dans le nouvel onglet");
  await expect(page.getByText(enregistre)).toBeHidden();
  await enregistrer(page, depart);
  await expect(page.getByText(enregistre)).toBeVisible();
  await page.reload();
  await expect(page.getByLabel(champ)).toHaveValue(depart);
}
