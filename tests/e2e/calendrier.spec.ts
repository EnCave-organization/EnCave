import { expect, test, type Page } from "@playwright/test";

// Parcours E2 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

async function nouvelleOffrePubliee(page: Page, titre: string) {
  await page.goto(`${CAVE}/offres/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByLabel("Prix en CHF, TVA incluse").fill("20");
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await page.getByRole("button", { name: "Publier sans ces langues" }).click();
  await expect(page.getByText("Publiée, sans créneau").first()).toBeVisible();
}

test("une offre publiée sans créneau devient réservable en cochant une heure", async ({ page }) => {
  const titre = `Créneaux e2e ${Date.now()}`;
  await nouvelleOffrePubliee(page, titre);
  await page.getByRole("link", { name: "Disponibilités" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Disponibilités" })).toBeVisible();
  await expect(page.getByText("Personne ne peut la réserver")).toBeVisible();
  await sansDefilementHorizontal(page);

  // E2.1 : une heure pour tous les jours, puis on décoche le dimanche dans la grille.
  const ajout = page.getByRole("form", { name: "Ajouter une heure" });
  for (const j of ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]) await ajout.getByText(j, { exact: true }).click();
  await ajout.getByLabel("Heure").fill("11:00");
  await ajout.getByRole("button", { name: "Ajouter cette heure" }).click();
  await expect(page.getByText(`« ${titre} » est maintenant réservable.`)).toBeVisible();
  await expect(page.getByText("Personne ne peut la réserver")).toHaveCount(0);
  const debut = Date.now();
  await page.getByRole("button", { name: "Dimanche 11:00" }).click();
  await expect(page.getByRole("button", { name: "Dimanche 11:00" })).toHaveAttribute("aria-pressed", "false");
  console.log(`Décocher un horaire : ${Date.now() - debut} ms`);
  await sansDefilementHorizontal(page);

  await page.goto(`${CAVE}/offres`);
  const ligne = page.getByRole("listitem").filter({ hasText: titre });
  await expect(ligne.getByText(/créneaux à venir/)).toBeVisible();
});

test("dates précises, puis sur demande", async ({ page }) => {
  const titre = `Dates e2e ${Date.now()}`;
  await nouvelleOffrePubliee(page, titre);
  await page.getByRole("link", { name: "Disponibilités" }).click();
  await page.getByRole("button", { name: "Dates précises" }).click();
  await expect(page.getByRole("button", { name: "Dates précises" })).toHaveAttribute("aria-pressed", "true");
  const ajout = page.getByRole("form", { name: "Ajouter une date" });
  const dans10Jours = new Date(Date.now() + 10 * 86_400_000).toISOString().slice(0, 10);
  await ajout.getByLabel("Date").fill(dans10Jours);
  await ajout.getByLabel("Heure").fill("19:00");
  await ajout.getByRole("button", { name: "Ajouter la date" }).click();
  await expect(page.getByText(`« ${titre} » est maintenant réservable.`)).toBeVisible();
  const prochains = page.getByRole("region", { name: "Prochains créneaux" });
  await expect(prochains.getByText(/, 19:00/)).toBeVisible();

  await page.getByRole("button", { name: /^Retirer le / }).click();
  await expect(page.getByText("Personne ne peut la réserver")).toBeVisible();

  await page.getByRole("button", { name: "Sur demande" }).click();
  await expect(page.getByText("Pas de créneau fixe", { exact: true })).toBeVisible();
  await expect(page.getByText("Personne ne peut la réserver")).toHaveCount(0);
});

test("agenda : vues jour, semaine, mois, et bloquer un créneau d'un geste", async ({ page }) => {
  // La dégustation des cépages a des créneaux du mardi au samedi (seed) : on cherche le prochain mardi.
  // Les fermetures de la démo (fêtes, carnaval) sont évitées.
  const fermee = (x: string) => (x >= "2026-12-24" && x <= "2027-01-04") || (x >= "2027-02-15" && x <= "2027-02-21");
  const d = new Date();
  let mardi = "";
  do {
    d.setDate(d.getDate() + 1);
    mardi = d.toISOString().slice(0, 10);
  } while (d.getDay() !== 2 || fermee(mardi));
  await page.goto(`${CAVE}/agenda?v=jour&d=${mardi}`);
  await expect(page.getByRole("heading", { level: 1, name: "Agenda" })).toBeVisible();
  const carte = page.getByRole("region", { name: "15:00, Dégustation des cépages autochtones" });
  await expect(carte.getByText("0 / 12")).toBeVisible();
  await sansDefilementHorizontal(page);

  await carte.getByRole("button", { name: "Bloquer" }).click();
  await expect(page.getByText("Créneau bloqué. Personne ne peut plus le réserver.")).toBeVisible();
  await expect(carte.getByText("Bloqué : Bloqué à la main")).toBeVisible();
  await page.getByRole("status").getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByText("Créneau de nouveau réservable.")).toBeVisible();
  await expect(carte.getByRole("button", { name: "Bloquer" })).toBeVisible();

  await page.getByRole("link", { name: "Semaine", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Semaine du / })).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.getByRole("link", { name: "Mois", exact: true }).click();
  await expect(page.getByRole("link", { name: /, \d+ créneaux, \d+ personnes/ }).first()).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("fermeture : ajoutée, visible dans l'agenda, retirée", async ({ page }) => {
  const jour = new Date(Date.now() + 200 * 86_400_000).toISOString().slice(0, 10);
  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Motif").fill("Vendanges e2e");
  await page.getByLabel("Du", { exact: true }).fill(jour);
  await page.getByLabel("Au", { exact: true }).fill(jour);
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await expect(page.getByText("Fermeture ajoutée.")).toBeVisible();
  await page.goto(`${CAVE}/agenda?v=jour&d=${jour}`);
  await expect(page.getByText("Fermé : Vendanges e2e")).toBeVisible();
  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByRole("button", { name: "Retirer la fermeture Vendanges e2e" }).click();
  await expect(page.getByText("Fermeture retirée.")).toBeVisible();
});

test("l'adresse d'une offre inconnue répond 404", async ({ page }) => {
  await page.goto(`${CAVE}/offres/00000000-0000-4000-8000-000000000000/disponibilites`);
  await expect(page.getByText(/introuvable|n'existe pas|404/i).first()).toBeVisible();
});
