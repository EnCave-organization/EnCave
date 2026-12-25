import { expect, test } from "@playwright/test";
import { creerOffreEnEtapes, jourOuvert } from "./aide-offre";

// E4.7 : une réservation du site se voit comme nouvelle, jusqu'à la première vraie ouverture de sa fiche.
const CAVE = "/cave/trois-murets";

test("« Nouvelle » : posée par le site, gardée au préchargement, retirée à l'ouverture", async ({ page }) => {
  const marque = Date.now();
  const nom = `TEST nouvelle ${marque}`;
  const date = jourOuvert(30);
  const offre = await creerOffreEnEtapes(page, CAVE, { titre: `Nouvelle ${marque}`, dates: [{ date, heure: "11:15" }] });
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${marque % 250}` });
  await page.goto(`/r/trois-murets?${new URLSearchParams({ lang: "fr", offre, mois: date.slice(0, 7), date, heure: "11:15", a: "2", etape: "coordonnees" })}`);
  const nomVisiteur = page.getByLabel("Prénom et nom");
  if (!(await nomVisiteur.isVisible())) await page.locator("form button[type=submit]").filter({ visible: true }).click();
  await nomVisiteur.fill(nom);
  await page.getByLabel("E-mail").fill(`nouvelle-${marque}@example.com`);
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: /^Réserver/ }).click();
  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible();

  const liste = `${CAVE}/reservations?q=${encodeURIComponent(nom)}`;
  const pastille = page.getByText("Nouvelle", { exact: true }).filter({ visible: true });
  await page.goto(liste);
  await expect(pastille).toBeVisible();
  // Next a eu le temps de précharger la fiche : personne ne l'a ouverte.
  await page.waitForLoadState("networkidle");
  await page.goto(`${CAVE}/agenda?v=jour&d=${date}`);
  await expect(page.locator(".ag-resa li").filter({ hasText: nom }).getByText("Nouvelle", { exact: true })).toBeVisible();

  await page.goto(liste);
  await page.getByRole("link", { name: nom }).click();
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  // L'écriture suit l'affichage : la liste relue au serveur ne la montre plus.
  await expect(async () => {
    await page.goto(liste);
    await expect(page.getByRole("link", { name: nom })).toBeVisible();
    await expect(pastille).toHaveCount(0, { timeout: 500 });
  }).toPass({ timeout: 10_000 });
});
