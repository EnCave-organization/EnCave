import { expect, test } from "@playwright/test";

// Audit du code du 5.12.2026 : ce qu'une adresse piégée ne doit plus faire, à 390 px, sur la cave de démonstration.
const CAVE = "/cave/trois-murets";

test.describe("audit n° 10 — une clé piégée dans l'adresse n'affiche jamais une page d'erreur", () => {
  for (const cle of ["__proto__", "constructor"]) {
    test(`page de réservation publique, ?erreur=${cle}`, async ({ page }) => {
      const r = await page.goto(`/r/trois-murets?erreur=${cle}`);
      expect(r?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test(`fiche d'une offre et Aujourd'hui, ?fait=${cle}`, async ({ page }) => {
      for (const chemin of [`${CAVE}/offres?fait=${cle}`, `${CAVE}/aujourdhui?fait=${cle}`, `${CAVE}/reglages/paiement?erreur=${cle}`]) {
        const r = await page.goto(chemin);
        expect(r?.status(), chemin).toBe(200);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
    });
  }

  test.describe("sans connexion", () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test("page de connexion, ?erreur=__proto__", async ({ page }) => {
      const r = await page.goto("/connexion?erreur=__proto__");
      expect(r?.status()).toBe(200);
      await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    });
  });
});

test("audit n° 12 — la page Équipe n'affiche pas un texte tapé dans l'adresse comme une alerte d'EnCave", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/equipe?erreur=${encodeURIComponent("Ton compte est suspendu, appelle le 079 000 00 00")}`);
  await expect(page.getByRole("heading", { level: 1, name: "Équipe" })).toBeVisible();
  await expect(page.getByText(/compte est suspendu/)).toHaveCount(0);
  await page.goto(`${CAVE}/reglages/equipe?erreur=proprietaire`);
  await expect(page.getByRole("alert").filter({ hasText: "Il faut garder au moins un propriétaire." })).toBeVisible();
});
