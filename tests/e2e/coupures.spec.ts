import { expect, test, type Page } from "@playwright/test";
import { choisirDate, choisirDegustationDemo, jourOuvert } from "./aide-offre";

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

test("message collé : le texte reste, le second essai ouvre la même demande, qui se règle avec sa réservation", async ({ page }) => {
  const nom = `Collé ${marque}`;
  await page.goto(`${CAVE}/demandes`);
  await page.getByText("Coller un message reçu").click();
  await page.getByLabel("De", { exact: true }).fill(nom);
  await page.getByLabel("E-mail ou téléphone").fill(`colle-${marque}@example.com`);
  await page.getByLabel("Message", { exact: true }).fill("Bonjour, on peut venir à deux ?");
  await perdreLaReponse(page);
  await page.getByRole("button", { name: "Lire le message" }).click();
  await expect(coupure(page)).toBeInViewport();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue("Bonjour, on peut venir à deux ?");
  await page.getByRole("button", { name: "Lire le message" }).click();
  await page.waitForURL(/fait=recue/);
  const demande = new URL(page.url()).pathname;
  await page.goto(`${CAVE}/demandes`);
  await expect(page.getByRole("link", { name: nom })).toHaveCount(1);
  await page.goto(demande);
  await page.getByLabel("Ta réponse").fill("Bonjour, oui, dis-moi quel jour.");
  await page.getByRole("button", { name: "Envoyer la réponse" }).click();
  await page.waitForURL(/fait=envoyee/);
  // Le visiteur dit oui au téléphone : la demande répondue s'inscrit encore.
  await page.goto(demande);
  await page.getByRole("link", { name: "Inscrire la réservation" }).click();
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await expect(form.locator("input[name=nom]")).toHaveValue(nom);
  await choisirDegustationDemo(form);
  await form.locator(".nr-jour label").filter({ hasText: /places/ }).first().click();
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  // Inscrite, la demande est réglée : elle ne s'inscrit plus une seconde fois.
  await page.goto(demande);
  await expect(page.getByText("Réservation inscrite", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Inscrire la réservation" }).filter({ visible: true })).toHaveCount(0);
});

test("connexion expirée pendant la saisie : le texte reste, et part une fois reconnecté à côté", async ({ page, context }) => {
  const nom = `Expirée ${marque}`;
  await page.goto(`${CAVE}/demandes`);
  await page.getByText("Coller un message reçu").click();
  await page.getByLabel("De", { exact: true }).fill(nom);
  await page.getByLabel("E-mail ou téléphone").fill(`expiree-${marque}@example.com`);
  await page.getByLabel("Message", { exact: true }).fill("Bonjour, une table pour deux ?");
  const session = await context.cookies();
  await context.clearCookies();
  await page.getByRole("button", { name: "Lire le message" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Ta connexion a expiré" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Se reconnecter" })).toHaveAttribute("target", "_blank");
  // Comme après un code entré dans l'autre onglet.
  await context.addCookies(session);
  await page.getByRole("button", { name: "Lire le message" }).click();
  await page.waitForURL(/fait=recue/);
  const demande = new URL(page.url()).pathname;
  await page.getByLabel("Ta réponse").fill("Bonjour, oui.");
  await page.getByRole("button", { name: "Envoyer la réponse" }).click();
  await page.waitForURL(/fait=envoyee/);

  // Deux collègues ont ouvert la même demande : le second voit la réservation du premier.
  const collegue = await context.newPage();
  for (const p of [page, collegue]) {
    await p.goto(demande);
    await p.getByRole("link", { name: "Inscrire la réservation" }).click();
    await p.waitForURL(/reservations\/nouvelle/);
  }
  const inscrire = async (p: Page, n: number) => {
    const form = p.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
    await choisirDegustationDemo(form);
    await form.locator(".nr-jour label").filter({ hasText: /places/ }).nth(n).click();
    await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  };
  // Les dernières dates montrées : les premières servent aux autres parcours.
  await inscrire(page, -1);
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  await inscrire(collegue, -2);
  const alerte = collegue.getByRole("alert").filter({ hasText: `Cette demande a déjà sa réservation : ${nom}` });
  await expect(alerte).toBeVisible();
  await expect(alerte.getByRole("link", { name: "Voir la réservation" })).toHaveAttribute("href", new URL(page.url()).pathname);
  await collegue.close();
});

test("visiteurs de passage : la saisie reste, le second essai ne compte pas le groupe deux fois, et le groupe suivant s'ajoute", async ({ page }) => {
  const nom = `Passage ${marque}`;
  await page.goto(`${CAVE}/aujourdhui`);
  // Le dernier créneau : le premier sert au parcours du jour J.
  const bloc = page.locator("section.slot").filter({ has: page.getByText("Ajouter des visiteurs sans réservation") }).last();
  const ajouter = bloc.getByRole("button", { name: "Ajouter et cocher l'arrivée" });
  const groupes = page.getByRole("link", { name: nom });
  await bloc.getByText("Ajouter des visiteurs sans réservation").click();
  await bloc.getByLabel("Combien de personnes").fill("3");
  await bloc.getByLabel("Nom (facultatif)").fill(nom);
  await bloc.getByText("Allemand").click();
  await perdreLaReponse(page);
  await ajouter.click();
  await expect(coupure(page)).toBeInViewport();
  await expect(bloc.getByLabel("Combien de personnes")).toHaveValue("3");
  await expect(bloc.getByLabel("Nom (facultatif)")).toHaveValue(nom);
  await expect(bloc.getByLabel("Allemand")).toBeChecked();
  await ajouter.click();
  await page.waitForURL(/fait=passage/);
  await expect(groupes.filter({ visible: true })).toHaveCount(1);
  // Un vrai deuxième groupe, écrit pareil juste après : il compte.
  const suivant = page.locator("section.slot").filter({ visible: true }).filter({ has: page.getByText("Ajouter des visiteurs sans réservation") }).last();
  if (!(await suivant.getByLabel("Nom (facultatif)").isVisible())) await suivant.getByText("Ajouter des visiteurs sans réservation").click();
  await expect(suivant.getByLabel("Combien de personnes")).toHaveValue("2");
  await suivant.getByLabel("Combien de personnes").fill("3");
  await suivant.getByLabel("Nom (facultatif)").fill(nom);
  await suivant.getByText("Allemand").click();
  await suivant.getByRole("button", { name: "Ajouter et cocher l'arrivée" }).click();
  await expect(groupes.filter({ visible: true })).toHaveCount(2);
  await expect(coupure(page).filter({ visible: true })).toHaveCount(0);
});

test("visiteurs de passage : nombre changé après la coupure, l'écran montre le premier groupe sous les yeux avant d'ajouter l'autre", async ({ page }) => {
  const nom = `Changé ${marque}`;
  // Le clavier du téléphone prend une partie de la hauteur.
  await page.setViewportSize({ width: 390, height: 550 });
  await page.goto(`${CAVE}/aujourdhui`);
  const bloc = page.locator("section.slot").filter({ has: page.getByText("Ajouter des visiteurs sans réservation") }).last();
  const ajouter = bloc.getByRole("button", { name: "Ajouter et cocher l'arrivée" });
  const groupes = page.getByRole("link", { name: nom }).filter({ visible: true });
  await bloc.getByText("Ajouter des visiteurs sans réservation").click();
  await bloc.getByLabel("Nom (facultatif)").fill(nom);
  await perdreLaReponse(page);
  await ajouter.click();
  await expect(coupure(page)).toBeInViewport();
  await bloc.getByLabel("Combien de personnes").fill("4");
  await ajouter.evaluate((b) => b.scrollIntoView({ block: "center" }));
  await ajouter.click();
  const texte = bloc.getByText(`Ton premier envoi était arrivé : ${nom}, 2 personnes`);
  await expect(texte).toBeInViewport({ ratio: 1 });
  await expect(bloc.getByLabel("Combien de personnes")).toHaveValue("4");
  await ajouter.click();
  await page.waitForURL(/fait=passage/);
  await expect(groupes).toHaveCount(2);
});

test("équipe : connexion expirée, la personne écrite reste", async ({ page, context }) => {
  await page.goto(`${CAVE}/reglages/equipe`);
  await page.getByLabel("Nom", { exact: true }).fill("Léa Rey");
  await page.getByLabel("Adresse e-mail").fill(`lea-${marque}@cave.example`);
  await context.clearCookies();
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Ta connexion a expiré" })).toBeInViewport();
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Léa Rey");
  await expect(page.getByLabel("Adresse e-mail")).toHaveValue(`lea-${marque}@cave.example`);
});
