import { expect, test, type Page } from "@playwright/test";
import { choisirDate, creerOffreEnEtapes, jourOuvert, taperHeure } from "./aide-offre";

// Parcours E2 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

const feuilleAbsente = (page: Page) => page.getByRole("dialog", { name: "Fermer ces jours" });

/** Une offre publiée sans créneau : brouillon en étapes, puis « Publier » depuis sa fiche (qui n'exige pas de créneau). */
async function nouvelleOffrePubliee(page: Page, titre: string) {
  const id = await creerOffreEnEtapes(page, CAVE, { titre, publier: false });
  await page.goto(`${CAVE}/offres/${id}`);
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await page.getByRole("button", { name: "Publier sans ces langues" }).click();
  await page.waitForURL(/\/offres\?/);
  await page.goto(`${CAVE}/offres/${id}`);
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
  await ajout.getByRole("button", { name: /^Heure :/ }).click();
  await taperHeure(page, "11:00");
  await ajout.getByRole("button", { name: "Ajouter cette heure" }).click();
  await expect(page.getByText(`« ${titre} » est maintenant réservable.`)).toBeVisible();
  await expect(page.getByText("Personne ne peut la réserver")).toHaveCount(0);
  // La grille se relit en une phrase, et un jour décoché s'y voit.
  await expect(page.locator(".ec-well")).toContainText("Tous les jours à 11 h. Jusqu'à");
  const debut = Date.now();
  await page.getByRole("button", { name: "Dimanche 11:00" }).click();
  await expect(page.getByRole("button", { name: "Dimanche 11:00" })).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".ec-well")).toContainText("Du lundi au samedi à 11 h. Jusqu'à");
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
  // Les champs vides, « Choisir la date » et « Choisir l'heure », restent dans le cadre au téléphone (ils dépassaient à droite).
  const depasse = await ajout.evaluate((f) => [...f.querySelectorAll("button")].filter((b) => b.getBoundingClientRect().right > f.getBoundingClientRect().right + 0.5).length);
  expect(depasse).toBe(0);
  const dans10Jours = jourOuvert(10);
  await choisirDate(page, "Date", dans10Jours);
  await ajout.getByRole("button", { name: /^Heure :/ }).click();
  await taperHeure(page, "19:00");
  await ajout.getByRole("button", { name: "Ajouter la date" }).click();
  await expect(page.getByText(`« ${titre} » est maintenant réservable.`)).toBeVisible();
  await expect(page.locator(".ec-well")).toContainText("à 19 h. Jusqu'à");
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
  const carte = page.getByRole("region", { name: "15:00, Dégustation des cépages autochtones", exact: true });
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
  await choisirDate(page, "Du", jour);
  // « Au » reprend tout de suite le jour choisi dans « Du » : une fermeture d'un seul jour n'a rien d'autre à choisir.
  await expect(page.getByRole("button", { name: /^Au : (?!Choisir)/ })).toBeVisible();
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await expect(page.getByText("Fermeture ajoutée.")).toBeVisible();
  await page.goto(`${CAVE}/agenda?v=jour&d=${jour}`);
  await expect(page.getByText("Fermé : Vendanges e2e")).toBeVisible();
  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Retirer la fermeture Vendanges e2e", { exact: true }).click();
  await page.getByRole("button", { name: "Oui, retirer" }).filter({ visible: true }).click();
  await expect(page.getByText("Fermeture retirée.")).toBeVisible();
});

test("l'adresse d'une offre inconnue répond 404", async ({ page }) => {
  await page.goto(`${CAVE}/offres/00000000-0000-4000-8000-000000000000/disponibilites`);
  await expect(page.getByText(/introuvable|n'existe pas|404/i).first()).toBeVisible();
});

test("mois : agrandir un jour, puis glisser sur trois jours pour les fermer", async ({ page }) => {
  // Un mois loin dans le futur, sans fermeture de démonstration.
  const d = new Date(Date.now() + 120 * 86_400_000);
  const jour = (n: number) => `${d.toISOString().slice(0, 8)}${String(n).padStart(2, "0")}`;
  await page.goto(`${CAVE}/agenda?v=mois&d=${jour(15)}`);
  await page.locator(`[data-date="${jour(10)}"]`).click();
  await expect(page).toHaveURL(new RegExp(`j=${jour(10)}`));
  await expect(page.getByRole("link", { name: "Ouvrir la journée" })).toBeVisible();
  await sansDefilementHorizontal(page);

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${CAVE}/agenda?v=mois&d=${jour(15)}`);
  await expect(feuilleAbsente(page)).toHaveCount(0);
  const debut = page.locator(`[data-date="${jour(12)}"]`);
  const fin = page.locator(`[data-date="${jour(14)}"]`);
  await expect(debut).toBeVisible();
  const a = (await debut.boundingBox())!;
  const b = (await fin.boundingBox())!;
  await page.mouse.move(a.x + 10, a.y + 10);
  await page.mouse.down();
  await page.mouse.move(b.x + 10, b.y + 10, { steps: 8 });
  await page.mouse.up();
  const feuille = page.getByRole("dialog", { name: "Fermer ces jours" });
  await expect(feuille).toBeVisible();
  await expect(feuille.getByText(/^Du /)).toContainText(String(Number(jour(12).slice(8))));
  await feuille.getByLabel("Motif").fill("Glisser e2e");
  await feuille.getByRole("button", { name: "Fermer ces jours" }).click();
  await expect(page.getByText("Fermeture ajoutée. Aucune réservation ces jours-là.")).toBeVisible();
  await expect(page.locator(`[data-date="${jour(13)}"]`).getByText("Fermé")).toBeVisible();

  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Retirer la fermeture Glisser e2e", { exact: true }).click();
  await page.getByRole("button", { name: "Oui, retirer" }).filter({ visible: true }).click();
  await expect(page.getByText("Fermeture retirée.")).toBeVisible();
});

test("semaine : glisser un événement vers le jour suivant le déplace", async ({ page }) => {
  // Une date d'événement à venir, posée pour ce test.
  const titre = `Glisser e2e ${Date.now()}`;
  // Un mercredi dans environ trois mois, loin des fermetures de démonstration ; la date est posée dès la création (D-088).
  const x = new Date(Date.now() + 90 * 86_400_000);
  while (x.getDay() !== 3) x.setDate(x.getDate() + 1);
  const mercredi = x.toISOString().slice(0, 10);
  const jeudi = new Date(x.getTime() + 86_400_000).toISOString().slice(0, 10);
  await creerOffreEnEtapes(page, CAVE, { titre, dates: [{ date: mercredi, heure: "18:00" }] });
  await expect(page.getByText("Offre publiée : les visiteurs peuvent la réserver.")).toBeVisible();

  await page.setViewportSize({ width: 1280, height: 900 });
  // On arrive d'une semaine plus tôt, avec la flèche : le retour doit suivre la semaine affichée.
  const avant = new Date(x.getTime() - 7 * 86_400_000).toISOString().slice(0, 10);
  await page.goto(`${CAVE}/agenda?v=semaine&d=${avant}`);
  await page.getByRole("link", { name: "Suivant" }).click();
  await expect(page.locator(`[data-jour="${mercredi}"]`)).toBeVisible();
  const tuile = page.locator(`[data-deplacer][data-date="${mercredi}"]`).filter({ hasText: titre });
  await expect(tuile).toBeVisible();
  await tuile.scrollIntoViewIfNeeded();
  const t = (await tuile.boundingBox())!;
  const cible = (await page.locator(`[data-jour="${jeudi}"]`).boundingBox())!;
  await page.mouse.move(t.x + 10, t.y + 10);
  await page.mouse.down();
  // Même hauteur que la tuile, dans la colonne du jeudi (les jours sont côte à côte sur ordinateur).
  await page.mouse.move(cible.x + 30, t.y + 10, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByText("Créneau déplacé.")).toBeVisible();
  await expect(page.locator(`[data-jour="${jeudi}"]`)).toBeVisible();
  await expect(page.locator(`[data-deplacer][data-date="${jeudi}"]`).filter({ hasText: titre })).toBeVisible();
});
