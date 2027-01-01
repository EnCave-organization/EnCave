import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

// Parcours E8 sur la cave de démonstration, à 390 px. Mode essai (D-079) : le paiement est simulé, aucun argent ne bouge.
// Le semis met la « Soirée raclette et Cornalin » en paiement complet à la réservation.
const CAVE = "/cave/trois-murets";
const marque = Date.now();
const NOM = `TEST paiement ${marque}`;

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `203.0.113.${marque % 250}` });
});

async function sansDefilementHorizontal(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

test("E8.1, E8.2 — le visiteur paie l'événement en entier avec TWINT, la réservation est confirmée", async ({ page }) => {
  await page.goto("/r/trois-murets?lang=fr");
  await page.locator(".mod-offer").filter({ hasText: /Soirée raclette/ }).click();
  await page.locator("a.mod-time").first().click();
  await page.locator("input[name=a]").fill("2");
  await page.locator("form button[type=submit]").click();
  await page.getByLabel("Prénom et nom").fill(NOM);
  await page.getByLabel("E-mail").fill(`paiement-${marque}@example.com`);
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: "Payer · 130 CHF" }).click();

  await expect(page.getByRole("heading", { name: "Paiement" })).toBeVisible();
  await expect(page.getByText("Mode démonstration : rien n'est débité.")).toBeVisible();
  await expect(page.locator(".mod-hint", { hasText: "Vos places sont gardées pour vous 15 minutes, le temps de payer." })).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.getByRole("button", { name: "Payer avec TWINT" }).click();

  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible();
  await expect(page.getByText("130 CHF payés en ligne (TWINT)")).toBeVisible();
});

test("E8.4 — la cave voit le paiement dans la fiche et rembourse en partie", async ({ page }) => {
  await page.goto(`${CAVE}/reservations?q=${encodeURIComponent(NOM)}`);
  await page.getByRole("link", { name: NOM }).first().click();
  const carte = page.locator("section.pay-fiche").filter({ visible: true });
  await expect(carte.getByText("Payé en ligne", { exact: true })).toBeVisible();
  await expect(carte.getByText("Payé par TWINT")).toBeVisible();
  await carte.locator("summary", { hasText: "Rembourser" }).click();
  await carte.getByLabel("Montant, en CHF").fill("200");
  await carte.getByRole("button", { name: "Confirmer le remboursement" }).click();
  // Plus que ce qui a été payé : refusé, rien ne bouge.
  await expect(page.getByText("Indique un montant à rembourser, au plus ce qui a été payé.")).toBeVisible();
  await carte.locator("summary", { hasText: "Rembourser" }).click();
  await carte.getByLabel("Montant, en CHF").fill("30");
  await carte.getByLabel("Motif").fill("Geste commercial");
  await carte.getByRole("button", { name: "Confirmer le remboursement" }).click();
  // L’adresse existe mais en mode essai les messages restent simulés.
  await expect(page.getByText("Remboursement fait.", { exact: true })).toBeVisible();
  const remboursement = page.locator(".line").filter({ has: page.getByText("Remboursement", { exact: true }), visible: true });
  await expect(remboursement.getByText(/Mode essai : rien n'est parti/)).toBeVisible();
  await expect(carte.getByText("Payé en ligne, 30 CHF remboursés")).toBeVisible();
  await expect(page.getByText("Remboursé : 30 CHF. Motif : geste commercial")).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("E8.4 — le réseau coupe après un remboursement : la saisie reste, et le renvoyer n'en fait pas un second", async ({ page }) => {
  await page.goto(`${CAVE}/reservations?q=${encodeURIComponent(NOM)}`);
  await page.getByRole("link", { name: NOM }).first().click();
  const carte = page.locator("section.pay-fiche").filter({ visible: true });
  await carte.locator("summary", { hasText: "Rembourser" }).click();
  await carte.getByLabel("Montant, en CHF").fill("20");
  await carte.getByLabel("Motif").fill("Deuxième geste");
  // Le serveur rembourse, mais sa réponse n'arrive jamais.
  await page.route("**/cave/**", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fetch({ maxRedirects: 0 });
    await route.abort("connectionreset");
  });
  await carte.getByRole("button", { name: "Confirmer le remboursement" }).click();
  await expect(carte.getByRole("alert").filter({ hasText: "Le réseau a coupé : ce n'est pas confirmé." })).toBeInViewport();
  await expect(carte.getByLabel("Montant, en CHF")).toHaveValue("20");
  await expect(carte.getByLabel("Motif")).toHaveValue("Deuxième geste");
  await page.unroute("**/cave/**");
  await carte.getByRole("button", { name: "Confirmer le remboursement" }).click();
  await expect(page.getByText("Un remboursement ou un paiement a été noté depuis l'ouverture de cette fiche.")).toBeVisible();
  await expect(carte.getByText("Payé en ligne, 50 CHF remboursés")).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("E8.5 — le relevé du mois et l'export pour la comptabilité", async ({ page }) => {
  await page.goto(`${CAVE}/paiements`);
  await expect(page.getByRole("heading", { level: 1, name: "Paiements" })).toBeVisible();
  await expect(page.getByText(`${NOM} · N°`).first()).toBeVisible();
  await sansDefilementHorizontal(page);
  const [telechargement] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exporter pour la comptabilité" }).click()]);
  const csv = await readFile(await telechargement.path(), "utf8");
  expect(csv).toContain("Date;Mouvement;Montant CHF;Moyen;Réservation;Visiteur;Offre;Référence");
  expect(csv).toContain(`Encaissement;130.00;TWINT`);
  expect(csv).toContain(`Remboursement;-30.00;TWINT`);
  expect(csv).toMatch(/;Net;/);
});

test("E8.6 — Réglages, Paiement : le propriétaire voit son compte de paiement, en mode essai sans bouton Stripe", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/paiement`);
  await expect(page.getByRole("heading", { level: 1, name: "Paiement en ligne" })).toBeVisible();
  const mobile = page.viewportSize()!.width < 900;
  if (mobile) await page.getByRole("button", { name: "Réglages : Paiement", exact: true }).click();
  await expect(page.getByRole("link", { name: "Paiement", exact: true })).toHaveAttribute("aria-current", "page");
  if (mobile) await page.keyboard.press("Escape");
  await expect(page.getByText("Les paiements sont simulés : aucun argent ne bouge.")).toBeVisible();
  await expect(page.getByText("Pas relié")).toBeVisible();
  await expect(page.getByRole("button", { name: "Relier mon compte Stripe" })).toHaveCount(0);
  await expect(page.getByText("TWINT 1,9 % + 0,30 CHF")).toBeVisible();
  // Retour de Sam (5.12.2026) : Stripe est facultatif, et la page le dit.
  await expect(page.getByRole("heading", { name: "Tu peux t'en passer" })).toBeVisible();
  await sansDefilementHorizontal(page);
});
