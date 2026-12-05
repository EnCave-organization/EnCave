import { expect, type Page } from "@playwright/test";

/** La session du propriétaire de démonstration, reprise par tous les parcours (playwright.config.ts). */
export const SESSION_PROPRIETAIRE = "tests/e2e/.session-proprietaire.json";

/** Se connecter à la cave de démonstration : son code s'affiche à l'écran (D-075). */
export async function seConnecter(page: Page, email: string, suite?: string) {
  await page.goto(suite ? `/connexion?suite=${encodeURIComponent(suite)}` : "/connexion");
  await page.getByLabel("Adresse e-mail").fill(email);
  await page.getByRole("button", { name: "Recevoir mon code" }).click();
  const bandeau = page.getByText(/Cave de démonstration : ton code est \d{3} \d{3}/);
  await expect(bandeau).toBeVisible();
  const code = (await bandeau.textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
  // Le code s'envoie tout seul au 6e chiffre (D-099) : on ne touche pas « Entrer ».
  await page.getByLabel("Chiffre 1 sur 6").fill(code);
  await page.waitForURL(/\/cave\//);
}
