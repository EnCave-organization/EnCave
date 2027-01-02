import { expect, test, type Page } from "@playwright/test";
import { creerOffreEnEtapes, ajouterHeure } from "./aide-offre";

// Parcours E1 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
const CAVE = "/cave/trois-murets/offres";

test.describe.configure({ mode: "serial" });

/** Sur téléphone, les étapes se passent avec « Continuer » : le prix à l'étape 3, puis jusqu'à « Relire et publier ». */
async function jusquARelire(page: Page) {
  const continuer = () => page.getByRole("button", { name: "Continuer" }).click();
  await continuer();
  await continuer();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("20");
  await continuer();
  await continuer();
  await continuer();
  await expect(page.getByRole("heading", { name: "Relire et publier" })).toBeVisible();
}

test("la liste range les offres : à régler, réservables, archivées", async ({ page }) => {
  await page.goto(CAVE);
  await expect(page.getByRole("heading", { level: 1, name: "Offres" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /À régler/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dégustation des cépages autochtones" }).first()).toBeVisible();
  await expect(page.getByText("Archivées")).toBeVisible();
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
});

test("créer une offre en six étapes, créneaux compris, et la publier en français seulement", async ({ page }) => {
  const titre = `Dégustation e2e ${Date.now()}`;
  const debut = Date.now();
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Nouvelle offre" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nouvelle offre" })).toBeVisible();
  // « Continuer » vérifie l'étape : sans titre, on reste, avec un message sous le champ (pas de bulle du navigateur).
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Ce champ est à remplir.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "L'offre" })).toBeVisible();
  await page.locator("input[name=titre]").fill(titre);
  await page.getByRole("button", { name: "Continuer" }).click();
  // Valeurs de départ tirées des réglages de la cave (seed).
  await expect(page.getByLabel("Lieu de rendez-vous", { exact: true })).toHaveValue("À la cave, Chemin des Murets 3, 1926 Fully");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("28");
  await page.getByRole("button", { name: "Continuer" }).click();
  // Aucun jour n'est coché d'avance.
  await ajouterHeure(page, "10:00");
  await expect(page.getByRole("button", { name: "Lundi 10:00" })).toHaveAttribute("aria-pressed", "false");
  // D-171 : un toucher met les jours où la cave reçoit (mardi à samedi), puis on ajoute le lundi.
  await page.getByRole("button", { name: "Mes jours d'ouverture" }).click();
  await expect(page.getByRole("button", { name: "Dimanche 10:00" })).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Lundi 10:00" }).click();
  await expect(page.getByText("Du lundi au samedi à 10 h. Jusqu'à", { exact: false })).toBeVisible();
  await ajouterHeure(page, "15:00");
  // Les jours pris d'un toucher suivent les heures ajoutées ensuite ; sans aucun jour, l'étape bloque.
  for (const jour of ["Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"]) await page.getByRole("button", { name: `${jour} 15:00` }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Coche au moins un jour pour 15:00, ou retire cette heure.")).toBeVisible();
  await page.getByRole("button", { name: "Retirer 15:00" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Créneaux réguliers · Du lundi au samedi à 10 h.")).toBeVisible();
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  // Retour à la liste, avec un message qui ouvre l'offre.
  await expect(page.getByText("Offre publiée : les visiteurs peuvent la réserver.")).toBeVisible();
  expect(Date.now() - debut).toBeLessThan(5 * 60_000);
  const ligne = page.getByRole("listitem").filter({ hasText: titre });
  await expect(ligne.getByText("FR", { exact: true })).toBeVisible();
  await expect(ligne.getByText("DE", { exact: true })).toHaveCount(0);
});

test("la phrase des créneaux montre une heure cochée de travers, sans déborder du téléphone", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(`Longue phrase e2e ${Date.now()}`);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Personnes au maximum").fill("8");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("20");
  await page.getByRole("button", { name: "Continuer" }).click();
  const cocher = async (heure: string, jours: string[]) => {
    await ajouterHeure(page, heure);
    for (const jour of jours) await page.getByRole("button", { name: `${jour} ${heure}` }).click();
  };
  await cocher("10:00", ["Lundi", "Mercredi", "Vendredi", "Samedi", "Dimanche"]);
  await cocher("14:00", ["Samedi", "Dimanche"]);
  await cocher("16:00", ["Lundi", "Mercredi", "Vendredi"]);
  const phrase = page.locator(".creneaux-saisie .ec-well");
  const lignes = () =>
    phrase.evaluate((p) => {
      const s = getComputedStyle(p);
      return Math.round((p.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / parseFloat(s.lineHeight));
    });
  await expect(phrase).toHaveText("Le lundi, le mercredi et le vendredi à 10 h et à 16 h. Le samedi et le dimanche à 10 h et à 14 h. Jusqu'à 8 personnes à chaque fois.");
  expect(await lignes()).toBe(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Mardi 14:00" }).click();
  await expect(phrase).toHaveText("Le lundi, le mercredi et le vendredi à 10 h et à 16 h. Le mardi à 14 h. Le samedi et le dimanche à 10 h et à 14 h. Jusqu'à 8 personnes à chaque fois.");
  await cocher("17:30", ["Jeudi", "Dimanche"]);
  await cocher("18:30", ["Mardi", "Jeudi"]);
  const longue = (await phrase.textContent())!;
  expect(longue).toContain("Le jeudi à");
  expect(longue.length).toBeGreaterThan(210); // tout près du seuil, 230 caractères
  expect(await lignes()).toBeLessThanOrEqual(5);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("l'allemand écrit après la publication : le message le dit, et le visiteur lit le titre allemand", async ({ page }) => {
  const titre = `Cinq vins e2e ${Date.now()}`;
  const allemand = `Fünf Weine e2e ${Date.now()}`;
  const id = await creerOffreEnEtapes(page, "/cave/trois-murets", { titre, heures: ["10:00"] });
  await page.goto(`${CAVE}/${id}`);
  await page.getByRole("tab", { name: /Allemand/ }).click();
  await page.getByRole("textbox", { name: "Titre en allemand" }).fill(allemand);
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Offre enregistrée. Elle est maintenant visible aussi en allemand.")).toBeVisible();
  await page.goto("/r/trois-murets?lang=de");
  const carte = page.getByRole("listitem").filter({ hasText: allemand });
  await expect(carte).toBeVisible();
  await expect(carte.getByText("Auf Französisch")).toHaveCount(0);
  await expect(page.getByText(titre)).toHaveCount(0);
});

test("publier sans créneau est refusé dans les étapes", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(`Sans créneau e2e ${Date.now()}`);
  await jusquARelire(page);
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Les créneaux" })).toBeVisible();
  await expect(page.getByText(/Ajoute au moins un créneau/).first()).toBeVisible();
});

test("« Publier » sur un brouillon déjà enregistré dit quelle langue reste à relire", async ({ page }) => {
  const titre = `Brouillon e2e ${Date.now()}`;
  const id = await creerOffreEnEtapes(page, "/cave/trois-murets", { titre, prix: "28", publier: false });
  await expect(page.getByText("Brouillon enregistré.", { exact: false })).toBeVisible();
  await page.goto(`${CAVE}/${id}`);
  // Campagne métier du 3.12.2026 : ici, « Publier » ne répondait rien.
  await page.getByRole("button", { name: "Publier", exact: true }).click();
  await expect(page.getByText(/Des langues n'ont pas de texte/)).toBeVisible();
  // Campagne 3 : une langue vide n'est pas dite « pas encore relue ».
  await expect(page.getByText(/Pas de texte en allemand et en anglais\./)).toBeVisible();
  await page.getByRole("button", { name: "Publier sans ces langues" }).click();
  await expect(page.getByText(/Elle sera réservable dès qu'elle aura un créneau à venir/)).toBeVisible();
});

test("une erreur de saisie s'affiche sous le champ, sans perdre ce qui est écrit", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill("Offre avec erreur");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Personnes au minimum").fill("8");
  await page.getByLabel("Personnes au maximum").fill("4");
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText("Le maximum doit être au moins égal au minimum.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Le déroulement" })).toBeVisible();
  await expect(page.locator("input[name=titre]")).toHaveValue("Offre avec erreur");
});

// E1.7 sans clé OpenRouter (CI) : l'échec de l'IA ne fait rien perdre et le dit.
test("si l'IA ne répond pas, l'offre est enregistrée et la cave peut écrire le texte elle-même", async ({ page }) => {
  const titre = `Visite e2e ${Date.now()}`;
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(titre);
  await jusquARelire(page);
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

// 27.12.2026 (Sam) : le champ caché de la photo prenait le focus et faisait glisser toute l'application hors de l'écran.
test("ajouter une photo : l'écran reste en place quand le champ prend le focus", async ({ page }) => {
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Dégustation des cépages autochtones" }).first().click();
  await page.getByLabel("Ajouter une photo").focus();
  await expect(page.locator("label.photo--add")).toBeInViewport();
  expect(await page.locator(".frame").evaluate((f) => f.scrollTop)).toBe(0);
});

// 3.6 : la photo se choisit dès la première étape. Sans stockage (CI), l'offre est créée quand même et le message le dit.
test("nouvelle offre : choisir la photo dès l'étape 1, l'offre est créée même si la photo ne peut pas partir", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(`Photo e2e ${Date.now()}`);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
  await page.getByLabel("Choisir une photo").setInputFiles({ name: "cave.png", mimeType: "image/png", buffer: png });
  await expect(page.getByAltText("Photo choisie")).toBeVisible();
  await jusquARelire(page);
  await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
  await expect(page.getByText(/Brouillon enregistré/)).toBeVisible();
});

// 3.2 : la durée se saisit en minutes (75 min), pas dans une liste.
test("nouvelle offre : une durée de 75 minutes se saisit et se retrouve dans le récapitulatif", async ({ page }) => {
  await page.goto(`${CAVE}/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(`Durée e2e ${Date.now()}`);
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Durée (en minutes)").fill("75");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByLabel("Prix en CHF, TVA incluse").fill("20");
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByText("Sur demande", { exact: true }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByText(/1 h 15/)).toBeVisible();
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

/** La fiche est arrivée et React a la main : écrire plus tôt mêlerait le nouveau texte à l'ancien. */
const fichePrete = (page: Page) => expect(page.locator("form.offer-form")).toHaveAttribute("data-prete", "oui");

test("la même offre dans deux onglets : le plus ancien n'écrase rien et propose de recharger", async ({ page, context }) => {
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Dégustation des cépages autochtones" }).first().click();
  await expect(page.getByRole("button", { name: "Enregistrer", exact: true })).toBeVisible();
  const ancien = await context.newPage();
  await ancien.goto(page.url());
  await fichePrete(page);
  await fichePrete(ancien);
  const infos = (p: Page) => p.getByLabel("Informations pratiques");
  const texte = `Parking derrière la cave ${Date.now()}`;
  await infos(ancien).fill("Écrit dans le vieil onglet");
  await infos(page).fill(texte);
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page).toHaveURL(/\/offres\?/);
  await ancien.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(ancien.getByText("Pas enregistré")).toBeInViewport();
  await expect(infos(ancien)).toHaveValue("Écrit dans le vieil onglet");
  // Insister ne passe pas, et ne perd pas la saisie.
  await ancien.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(ancien.getByRole("button", { name: "Enregistrer", exact: true })).toBeEnabled();
  await expect(ancien.getByText("Pas enregistré")).toBeInViewport();
  await expect(infos(ancien)).toHaveValue("Écrit dans le vieil onglet");
  await ancien.getByRole("link", { name: "Recharger l'offre" }).click();
  await expect(infos(ancien)).toHaveValue(texte);
  await fichePrete(ancien);
  await infos(ancien).fill(`${texte} bis`);
  await ancien.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(ancien).toHaveURL(/\/offres\?/);
});

test("l'IA refuse deux fois de suite : la fiche le dit à chaque fois", async ({ page }) => {
  await page.goto(CAVE);
  await page.getByRole("link", { name: "Journée découverte de Fully" }).first().click();
  await page.getByRole("tab", { name: /Anglais/ }).click();
  const refus = page.getByText("l'IA n'a pas pu proposer le texte");
  for (let essai = 0; essai < 2; essai++) {
    await page.getByRole("button", { name: /Proposer/ }).filter({ visible: true }).click();
    await expect(refus).toBeVisible();
    // Le message se retire seul ; le prochain refus doit le ramener.
    await expect(refus).toBeHidden({ timeout: 15_000 });
  }
});
