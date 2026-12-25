import { expect, test } from "@playwright/test";
import { seConnecter, seulSurLeCompte } from "./aide-connexion";

test.describe("connexion des caves (D-075)", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("sans connexion, le back-office mène à la page de connexion, puis revient à la cave", async ({ page }) => {
    await page.goto("/cave/trois-murets/offres?f=brouillons");
    // La page demandée est gardée en entier, pas seulement la cave (campagne connexion).
    await expect(page).toHaveURL(/\/connexion\?suite=%2Fcave%2Ftrois-murets%2Foffres%3Ff%3Dbrouillons/);
    await expect(page.getByRole("heading", { name: "Entre dans ta cave" })).toBeVisible();
    await seConnecter(page, "claire@trois-murets.example", "/cave/trois-murets/offres");
    await expect(page).toHaveURL(/\/cave\/trois-murets\/offres/);
  });

  test("un mauvais code est refusé et dit combien d'essais restent", async ({ page }) => {
    await page.goto("/connexion");
    await seulSurLeCompte("pierre@trois-murets.example", async () => {
      await page.getByLabel("Adresse e-mail").fill("pierre@trois-murets.example");
      await page.getByRole("button", { name: "Recevoir mon code" }).click();
      const code = (await page.getByText(/ton code est/).textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
      await page.getByLabel("Chiffre 1 sur 6").fill(code === "000000" ? "111111" : "000000");
      await expect(page.getByText("Ce n'est pas le bon code. Encore 4 essais.")).toBeVisible();
    });
  });

  test("une adresse inconnue voit le même écran, sans code à l'écran", async ({ page }) => {
    await page.goto("/connexion");
    // Une adresse neuve à chaque passage : la limite de 5 codes par heure et par adresse ne s'use pas d'un passage à l'autre.
    await page.getByLabel("Adresse e-mail").fill(`inconnu-${Date.now()}-${Math.floor(Math.random() * 1e6)}@exemple.ch`);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    // En mode essai (cas du parcours), aucun e-mail ne part et l'écran le dit, pour toute adresse sauf une cave fictive.
    await expect(page.getByText("Mode essai : aucun e-mail ne part.")).toBeVisible();
    await expect(page.getByText(/ton code est/)).toHaveCount(0);
  });

  test("D-081 : seul le propriétaire de la démo voit « Remettre la démo à zéro »", async ({ page }) => {
    await seConnecter(page, "pierre@trois-murets.example");
    await page.goto("/cave/trois-murets/compte");
    await expect(page.getByRole("heading", { name: "Mon compte" })).toBeVisible();
    await expect(page.getByText("Remettre la démo à zéro")).toHaveCount(0);
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    // Attendre la fin de la déconnexion : sinon /connexion voit encore la session et renvoie vers la cave.
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
    await seConnecter(page, "claire@trois-murets.example");
    await page.goto("/cave/trois-murets/compte");
    await page.getByText("Remettre la démo à zéro").click();
    // Deux gestes : ouvrir, puis confirmer. Le parcours ne confirme pas (les autres parcours partagent la base).
    await expect(page.getByRole("button", { name: "Oui, remettre à zéro" })).toBeVisible();
  });

  test("l'accueil voit l'agenda et les réservations, sans offres ni réglages ni bouton de saisie", async ({ page }) => {
    await seConnecter(page, "lea@trois-murets.example");
    await expect(page).toHaveURL(/\/cave\/trois-murets\/aujourdhui/);
    const menu = page.getByRole("navigation", { name: "Menu" }).last();
    await expect(menu.getByRole("link", { name: "Agenda" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Offres" })).toHaveCount(0);
    await expect(menu.getByRole("link", { name: "Réglages" })).toHaveCount(0);
    await expect(menu.getByRole("link", { name: /Demandes/ })).toHaveCount(0);
    await page.goto("/cave/trois-murets/offres");
    await expect(page).toHaveURL(/\/cave\/trois-murets\/aujourdhui/);
    await page.goto("/cave/trois-murets/reservations");
    await expect(page.getByRole("link", { name: "Nouvelle réservation" })).toHaveCount(0);
  });

  test("le propriétaire ajoute une personne à l'équipe, puis se déconnecte", async ({ page }) => {
    await seConnecter(page, "claire@trois-murets.example");
    await page.goto("/cave/trois-murets/reglages/equipe");
    await page.getByLabel("Nom").fill("Contact");
    await page.getByLabel("Adresse e-mail").fill("contact@provins.ch");
    await page.getByLabel(/^Bureau/).check();
    await page.getByRole("button", { name: "Ajouter" }).click();
    await expect(page.getByText(/utilise une adresse d’essai en .example/i)).toBeVisible();
    const email = `essai-${Date.now()}@trois-murets.example`;
    const nom = `Essai ${Date.now()}`;
    await page.getByLabel("Nom").fill(nom);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByLabel(/^Bureau/).check();
    await page.getByRole("button", { name: "Ajouter" }).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.getByRole("link", { name: `Retirer ${nom}` }).click();
    await page.getByRole("button", { name: `Oui, retirer ${nom}` }).click();
    await expect(page.getByText(email)).toHaveCount(0);
    await page.goto("/cave/trois-murets/compte");
    await page.getByRole("button", { name: "Se déconnecter" }).click();
    await expect(page.getByText("Tu es déconnecté.")).toBeVisible();
    await page.goto("/cave/trois-murets/reservations");
    await expect(page).toHaveURL(/\/connexion/);
  });

  test("une cave d'une autre personne reste introuvable", async ({ page }) => {
    await seConnecter(page, "claire@trois-murets.example");
    await page.goto("/cave/une-autre-cave/reservations");
    await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  });
});
