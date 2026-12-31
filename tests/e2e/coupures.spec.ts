import { expect, test, type Page } from "@playwright/test";
import { choisirDate, jourOuvert } from "./aide-offre";

// Le réseau coupe à l'envoi (vigneron novice, 31.12.2026) : l'écran reste avec la saisie, et réessayer n'enregistre jamais deux fois.
const CAVE = "/cave/trois-murets";
const marque = Date.now();

/** Le serveur reçoit et enregistre le prochain envoi, mais sa réponse n'arrive jamais. */
async function perdreLaReponse(page: Page) {
  let perdue = false;
  await page.route("**/cave/**", async (route) => {
    if (route.request().method() !== "POST" || perdue) return route.fallback();
    perdue = true;
    await route.fetch({ maxRedirects: 0 });
    await route.abort("connectionreset");
  });
}
const coupure = (page: Page) => page.getByRole("alert").filter({ hasText: "Le réseau a coupé : ce n'est pas confirmé." });

test("fermeture : le motif et les dates restent, le second essai n'en crée pas une deuxième", async ({ page }) => {
  const motif = `Coupure e2e ${marque}`;
  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Motif").fill(motif);
  // Loin des autres parcours : une fermeture leur prendrait leurs créneaux.
  const jour = jourOuvert(170);
  await choisirDate(page, "Du", jour);
  await choisirDate(page, "Au", jour);
  await perdreLaReponse(page);
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await expect(coupure(page)).toBeInViewport();
  await expect(page.getByLabel("Motif")).toHaveValue(motif);
  await expect(page.locator("input[name=du]")).toHaveValue(jour);
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await page.waitForURL(/fait=fermeture/);
  await expect(page.getByLabel(`Retirer la fermeture ${motif}`, { exact: true })).toHaveCount(1);
  await expect(page.getByLabel("Motif")).toHaveValue("");
  await page.getByLabel(`Retirer la fermeture ${motif}`, { exact: true }).click();
  await page.getByRole("button", { name: "Oui, retirer" }).filter({ visible: true }).click();
  await page.waitForURL(/fait=fermeture-retiree/);
});

test("nouvelle offre : ce qui est écrit après la coupure part au second essai, dans la même offre", async ({ page }) => {
  const titre = `Offre coupée ${marque}`;
  const description = "Écrite après la coupure.";
  await page.goto(`${CAVE}/offres/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await perdreLaReponse(page);
  const enregistrer = page.getByRole("button", { name: "Enregistrer le brouillon" });
  await enregistrer.click();
  await expect(coupure(page)).toBeInViewport();
  await expect(page.getByLabel("Titre", { exact: true })).toHaveValue(titre);
  await page.locator("textarea[name=description]").fill(description);
  await enregistrer.click();
  await page.waitForURL(/fait=brouillon&offre=/);
  const offre = new URL(page.url()).searchParams.get("offre");
  await expect(page.getByText(titre, { exact: true }).filter({ visible: true })).toHaveCount(1);
  await page.goto(`${CAVE}/offres/${offre}`);
  await expect(page.locator("textarea[name=description]")).toHaveValue(description);
});
