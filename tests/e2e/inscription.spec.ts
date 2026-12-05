import { expect, test, type Page } from "@playwright/test";

/**
 * D-099 — Inscription en libre-service : Entrer (le même écran que la connexion), le code à 6 cases,
 * « Ouvrir ma cave ». Adresses « .example » (jamais de boîte) : avec ENCAVE_DEMO=oui, le code s'affiche.
 * Une adresse IP au hasard par passage : les limites par IP restent actives sans s'user d'un passage à l'autre.
 */
const IP = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const MARQUE = Date.now().toString(36);

test.describe("inscription des caves (D-099)", () => {
  test.use({ storageState: { cookies: [], origins: [] }, extraHTTPHeaders: { "x-forwarded-for": IP } });

  let n = 0;
  const adresse = () => `claire-${MARQUE}-${++n}@inscription.example`;

  async function demanderCode(page: Page, chemin: string, email: string): Promise<string> {
    await page.goto(chemin);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const bandeau = page.getByText(/ton code est \d{3} \d{3}/);
    await expect(bandeau).toBeVisible();
    return (await bandeau.textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
  }

  /** Colle le code dans la première case, comme on le fait depuis un message ou le clavier du téléphone. */
  async function collerCode(page: Page, code: string) {
    await page.getByLabel("Chiffre 1 sur 6").focus();
    await page.evaluate((c) => {
      const dt = new DataTransfer();
      dt.setData("text", c);
      document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    }, code);
  }

  /** Une adresse neuve, confirmée par son code : on arrive sur « Ouvrir ma cave ». */
  async function arriverSurOuvrir(page: Page) {
    const code = await demanderCode(page, "/inscription", adresse());
    await collerCode(page, code);
    await expect(page.getByRole("heading", { name: "Bienvenue. Retrouve ta cave" })).toBeVisible();
  }

  test("/connexion et /inscription montrent le même écran « Entre dans ta cave », sans défilement horizontal", async ({ page }) => {
    for (const chemin of ["/connexion", "/inscription"]) {
      await page.goto(chemin);
      await expect(page.getByRole("heading", { name: "Entre dans ta cave" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Recevoir mon code" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${chemin} déborde`).toBe(true);
    }
  });

  test("une adresse inconnue : le code collé dans les 6 cases mène à « Ouvrir ma cave », sans toucher « Entrer »", async ({ page }) => {
    await arriverSurOuvrir(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("un mauvais code : message sous les cases, cases en rouge", async ({ page }) => {
    const code = await demanderCode(page, "/inscription", adresse());
    await collerCode(page, code === "000000" ? "111111" : "000000");
    await expect(page.getByRole("alert").filter({ hasText: "Ce n'est pas le bon code. Encore 4 essais." })).toBeVisible();
    await expect(page.getByLabel("Chiffre 1 sur 6")).toHaveAttribute("aria-invalid", "true");
  });

  test("claire@trois-murets.example par /inscription arrive dans Aujourd'hui de sa cave", async ({ page }) => {
    const code = await demanderCode(page, "/inscription", "claire@trois-murets.example");
    await collerCode(page, code);
    await expect(page).toHaveURL(/\/cave\/trois-murets\/aujourdhui/);
  });

  test("/inscription/cave sans session renvoie vers /inscription", async ({ page }) => {
    await page.goto("/inscription/cave");
    await expect(page).toHaveURL(/\/inscription$/);
  });

  test("chercher « fully » et choisir une fiche remplit les champs, qui restent modifiables", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByLabel("Nom ou commune de ta cave").fill("fully");
    const fiche = page.locator(".ouvrir-resultat:not([disabled])").first();
    await expect(fiche).toBeVisible();
    expect(await page.locator(".ouvrir-resultat").count()).toBeLessThanOrEqual(3);
    const nomFiche = (await fiche.locator("b").textContent())!;
    await fiche.click();
    await expect(page.getByLabel("Nom de la cave")).toHaveValue(nomFiche);
    await expect(page.getByLabel("Commune")).toHaveValue("Fully");
    await expect(page.getByLabel("Ton prénom")).toBeFocused();
    await page.getByLabel("Commune").fill("Fully (Valais)");
    await expect(page.getByLabel("Commune")).toHaveValue("Fully (Valais)");
  });

  test("« Ma cave n'est pas dans la liste » : champs vides, curseur sur le nom", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await expect(page.getByLabel("Nom de la cave")).toHaveValue("");
    await expect(page.getByLabel("Nom de la cave")).toBeFocused();
  });

  test("sans cocher les conditions : un message, et rien n'est créé", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await page.getByLabel("Nom de la cave").fill(`Cave Sans Case ${MARQUE}`);
    await page.getByLabel("Commune").fill("Fully");
    await page.getByLabel("Ton prénom").fill("Claire");
    await page.getByLabel("Ton nom").fill("Dorsaz");
    await page.getByRole("button", { name: "Ouvrir ma cave" }).click();
    await expect(page.getByText("Coche la case pour ouvrir ta cave.")).toBeVisible();
    await expect(page).toHaveURL(/\/inscription\/cave/);
    // Les valeurs saisies sont gardées.
    await expect(page.getByLabel("Nom de la cave")).toHaveValue(`Cave Sans Case ${MARQUE}`);
    // Aucune cave n'a été créée : la personne n'a toujours accès à aucune cave, elle revient ici.
    await page.goto(`/cave/sans-case-${MARQUE}/aujourdhui`);
    await expect(page).toHaveURL(/\/inscription\/cave$/);
  });

  test("les conditions et la confidentialité s'ouvrent dans un nouvel onglet", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    const [onglet] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "conditions d'utilisation" }).click()]);
    await expect(onglet.getByRole("heading", { name: "Conditions d'utilisation" })).toBeVisible();
    await expect(onglet.getByText(/en préparation/)).toBeVisible();
    await onglet.close();
    const [onglet2] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "politique de confidentialité" }).click()]);
    await expect(onglet2.getByRole("heading", { name: "Politique de confidentialité" })).toBeVisible();
  });

  test("l'envoi complet ouvre la cave de la personne, avec sa première page", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await page.getByLabel("Nom de la cave").fill(`Cave Essai ${MARQUE}`);
    await page.getByLabel("Commune").fill("Fully");
    await page.getByLabel("Site web").fill("www.essai-inscription.example");
    await page.getByLabel("Ton prénom").fill("Claire");
    await page.getByLabel("Ton nom").fill("Dorsaz");
    await page.getByLabel(/J'accepte les/).check();
    await page.getByRole("button", { name: "Ouvrir ma cave" }).click();
    // Étape 4 du plan : Aujourd'hui de la nouvelle cave. Les premiers pas (étape 5) prendront cette place.
    await expect(page).toHaveURL(new RegExp(`/cave/essai-${MARQUE}/aujourdhui`));
    await expect(page.getByRole("link", { name: `Cave Essai ${MARQUE}, mon compte` })).toBeVisible();
  });
});
