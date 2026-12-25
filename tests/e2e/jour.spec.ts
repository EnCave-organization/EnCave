import { expect, test, type Page } from "@playwright/test";

// Parcours E7 sur la cave de démonstration, à 390 px. Le semis pose deux visites le jour même (James Carter, Claire Rochat).
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

test.describe("E7 — Jour J et suivi", () => {
  test("la page du jour ouvre l'application : qui vient, à quelle heure, avec les remarques, vite", async ({ page }) => {
    const debut = Date.now();
    await page.goto(`${CAVE}/aujourdhui`);
    await expect(page.getByRole("heading", { level: 2, name: /Liste du jour/ })).toBeVisible();
    // Critère E7 : moins de 3 secondes (ici en local, base réveillée).
    expect(Date.now() - debut).toBeLessThan(3000);
    await expect(page.getByRole("link", { name: "James Carter" })).toBeVisible();
    await expect(page.getByText("Allergie aux noix")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu" }).last().getByRole("link", { name: "Aujourd'hui" })).toHaveAttribute("aria-current", "page");
    await sansDefilementHorizontal(page);
  });

  test("cocher l'arrivée d'un geste, puis noter ce qu'ils ont aimé ; un absent ne reçoit rien", async ({ page }) => {
    await page.goto(`${CAVE}/aujourdhui`);
    const james = page.locator("li.guest", { has: page.getByRole("link", { name: "James Carter" }) });
    await james.getByRole("button", { name: "Arrivé" }).click();
    await expect(page.getByText("Arrivée cochée.")).toBeVisible();
    await james.getByText("Ajouter une note").click();
    await james.getByLabel(/Ce qu'ils ont aimé/).fill("Ont aimé la Petite Arvine");
    await james.getByRole("button", { name: "A acheté du vin" }).click();
    await james.getByRole("button", { name: "Enregistrer la note" }).click();
    await expect(page.getByText("Note enregistrée dans la fiche.")).toBeVisible();
    await expect(james.locator(".g-after")).toHaveText("Ont aimé la Petite Arvine A acheté du vin.");
    await expect(james.getByRole("button", { name: "Enregistrer la note" })).toBeHidden();

    const claire = page.locator("li.guest", { has: page.getByRole("link", { name: "Claire Rochat" }) });
    await claire.getByRole("button", { name: "Absent" }).click();
    await expect(page.getByText(/Aucun message de suivi ne lui sera envoyé/)).toBeVisible();
    await expect(claire.getByText("Absence")).toBeVisible();
  });

  test("des visiteurs sans réservation : ajoutés au créneau, arrivée cochée", async ({ page }) => {
    await page.goto(`${CAVE}/aujourdhui`);
    const bloc = page.locator("section.slot").first();
    await bloc.getByText("Ajouter des visiteurs sans réservation").click();
    await bloc.getByLabel("Combien de personnes").fill("3");
    await bloc.getByText("Allemand").click();
    await bloc.getByRole("button", { name: "Ajouter et cocher l'arrivée" }).click();
    await expect(page.getByText("Visiteurs ajoutés, arrivée cochée.")).toBeVisible();
    const passage = page.locator("li.guest", { has: page.getByRole("link", { name: "Visiteurs de passage" }) }).first();
    await expect(passage.getByText("DE", { exact: true })).toBeVisible();
    await expect(passage.getByText("3 pers.")).toBeVisible();
  });

  test("réglages : le lien d'avis Google se colle une fois ; un lien faux est refusé", async ({ page }) => {
    await page.goto(`${CAVE}/reglages/messages`);
    const champ = page.getByLabel("Lien pour laisser un avis Google");
    // Le navigateur refuse déjà ce qui n'est pas une adresse ; EnCave refuse en plus ce qui n'est pas https.
    await champ.fill("http://exemple.ch/avis");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).first().click();
    await expect(page.getByText(/Ce lien d'avis n'est pas valable/)).toBeVisible();
    await page.getByLabel("Lien pour laisser un avis Google").fill("https://g.page/r/trois-murets/review");
    await page.getByRole("button", { name: "Enregistrer", exact: true }).first().click();
    await expect(page.getByText("Réglages enregistrés.")).toBeVisible();
    await expect(page.getByLabel("Lien pour laisser un avis Google")).toHaveValue("https://g.page/r/trois-murets/review");
  });

  test("D-091 : confirmer une demande d'un geste depuis Aujourd'hui, sans ouvrir la fiche ; « Voir » rouvre la fiche", async ({ page }) => {
    await page.goto(`${CAVE}/aujourdhui`);
    const demande = page.locator(".todo-row", { hasText: "À valider" }).first();
    await expect(demande.getByRole("link", { name: "Refuser" })).toBeVisible();
    await demande.getByRole("button", { name: "Confirmer" }).click();
    await expect(page).toHaveURL(/\/aujourdhui\?/);
    await expect(page.getByText("Réservation confirmée. Aucun message n'est envoyé au visiteur.")).toBeVisible();
    await page.locator(".ec-toast a", { hasText: "Voir" }).click();
    await expect(page.locator(".backlink")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
