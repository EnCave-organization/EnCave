import { expect, test } from "@playwright/test";

// Parcours E1 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
const CAVE = "/cave/trois-murets/offres";

test.describe.configure({ mode: "serial" });

test("la liste range les offres : à régler, réservables, archivées", async ({ page }) => {
  await page.goto(CAVE);
  await expect(page.getByRole("heading", { level: 1, name: "Offres" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /À régler/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dégustation des cépages autochtones" }).first()).toBeVisible();
  await expect(page.getByText("Archivées")).toBeVisible();
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
});

test("créer une offre et la publier en français seulement, au clavier", async ({ page }) => {
  const titre = `Dégustation e2e ${Date.now()}`;
  const debut = Date.now();
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Nouvelle offre" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nouvelle offre" })).toBeVisible();
  // Valeurs de départ tirées des réglages de la cave (seed).
  await expect(page.getByLabel("Lieu de rendez-vous", { exact: true })).toHaveValue("Au caveau, Chemin des Murets 3, 1926 Fully");
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByLabel("Prix en CHF, TVA incluse").fill("28");
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  // L'allemand et l'anglais n'ont pas de texte : la cave doit choisir explicitement.
  await expect(page.getByText(/Des langues n'ont pas de texte/)).toBeVisible();
  await page.getByRole("button", { name: "Publier sans ces langues" }).click();
  await expect(page.getByText("Publiée, sans créneau").first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  expect(Date.now() - debut).toBeLessThan(5 * 60_000);

  await page.goto(CAVE);
  const ligne = page.getByRole("listitem").filter({ hasText: titre });
  await expect(ligne.getByText("FR", { exact: true })).toBeVisible();
  await expect(ligne.getByText("DE", { exact: true })).toHaveCount(0);
});

test("« Publier » sur une offre déjà enregistrée dit quelle langue reste à relire", async ({ page }) => {
  const titre = `Brouillon e2e ${Date.now()}`;
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByLabel("Prix en CHF, TVA incluse").fill("28");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByText("Offre enregistrée.")).toBeVisible();
  // Campagne métier du 3.12.2026 : ici, « Publier » ne répondait rien.
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await expect(page.getByText(/Des langues n'ont pas de texte/)).toBeVisible();
  // Campagne 3 : une langue vide n'est pas dite « pas encore relue ».
  await expect(page.getByText(/Pas de texte en allemand et en anglais\./)).toBeVisible();
  await page.getByRole("button", { name: "Publier sans ces langues" }).click();
  await expect(page.getByText("Publiée, sans créneau").first()).toBeVisible();
});

test("une erreur de saisie s'affiche sous le champ, sans perdre ce qui est écrit", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill("Offre avec erreur");
  await page.getByLabel("Personnes au minimum").fill("8");
  await page.getByLabel("Personnes au maximum").fill("4");
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByText("Le maximum doit être au moins égal au minimum.")).toBeVisible();
  await expect(page.getByLabel("Titre", { exact: true })).toHaveValue("Offre avec erreur");
});

// E1.7 sans clé OpenRouter (CI) : l'échec de l'IA ne fait rien perdre et le dit.
test("si l'IA ne répond pas, l'offre est enregistrée et la cave peut écrire le texte elle-même", async ({ page }) => {
  const titre = `Visite e2e ${Date.now()}`;
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await page.getByRole("tab", { name: /Anglais/ }).click();
  await page.getByRole("button", { name: "Proposer le texte" }).last().click();
  await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  await expect(page.getByText(/l'IA n'a pas pu proposer le texte/)).toBeVisible();
  await expect(page.getByRole("tab", { name: /Anglais/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("textbox", { name: "Titre en anglais" })).toBeVisible();
});

// E1.6 sans stockage configuré (CI) : la photo est refusée avec une raison claire, la fiche reste en place.
test("ajouter une photo : refus expliqué sous le champ quand le stockage manque", async ({ page }) => {
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Dégustation des cépages autochtones" }).first().click();
  await expect(page.getByText("Une offre avec photo est réservée plus souvent.")).toBeVisible();
  // Un PNG de 1 × 1 pixel.
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Ajouter une photo").setInputFiles({ name: "cave.png", mimeType: "image/png", buffer: png });
  await expect(page.getByRole("alert").filter({ hasText: "stockage des photos" })).toBeVisible();
});

// E1.8 sans clé OpenRouter (CI) : rien n'est créé, la cave sait quoi faire.
test("dicter une offre : sans IA disponible, le refus est expliqué et rien n'est créé", async ({ page }) => {
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Dicter", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dicter une offre" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Commencer à parler" })).toBeVisible();
  await page
    .getByLabel("Ou choisis un message vocal déjà enregistré")
    .setInputFiles({ name: "message.webm", mimeType: "audio/webm", buffer: Buffer.alloc(2000, 1) });
  await expect(page.getByRole("alert").filter({ hasText: "remplir la fiche toi-même" })).toBeVisible();
  await expect(page).toHaveURL(/\/offres\/dicter$/);
});

test("dupliquer, archiver puis annuler l'archivage", async ({ page }) => {
  await page.goto(CAVE);
  const ligne = page.getByRole("listitem").filter({ hasText: "Soirée raclette et Cornalin" }).first();
  await ligne.getByLabel("Actions pour Soirée raclette et Cornalin").click();
  await ligne.getByRole("menuitem", { name: /Dupliquer/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Soirée raclette et Cornalin (copie)" })).toBeVisible();
  await expect(page.getByText("Brouillon").first()).toBeVisible();

  await page.goto(CAVE);
  const copie = page.getByRole("listitem").filter({ hasText: "Soirée raclette et Cornalin (copie)" }).first();
  await copie.getByLabel(/Actions pour/).click();
  await copie.getByRole("menuitem", { name: /Archiver/ }).click();
  await expect(page.getByText("L'offre est archivée. Ses réservations sont conservées.")).toBeVisible();
  await page.getByRole("status").getByRole("button", { name: "Annuler" }).click();
  await expect(page.getByText("L'offre est de nouveau dans tes offres.")).toBeVisible();
});

// Avec le rendu en continu, le code HTTP part avant la réponse de la base : on vérifie la page affichée.
test("une cave ou une offre inconnue donne une page introuvable", async ({ page }) => {
  await page.goto("/cave/cave-qui-n-existe-pas/offres");
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await page.goto(`${CAVE}/00000000-0000-4000-8000-000000000000`);
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await page.goto(`${CAVE}/pas-un-identifiant`);
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
});
