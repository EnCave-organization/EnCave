// Ouvre EnCave en local pour l'essayer comme une vraie personne. À importer depuis un script posé dans /tmp.
import { existsSync, mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("@playwright/test");

export const ADRESSE = "http://localhost:3100";
export const CAVE = `${ADRESSE}/cave/trois-murets`;
export const COMPTES = { proprietaire: "claire@trois-murets.example", bureau: "pierre@trois-murets.example", accueil: "lea@trois-murets.example" };

const DOSSIER = "/tmp/encave-verify";
/** La session gardée d'un compte, tant que le terrain n'a pas été relancé : on évite de se reconnecter à chaque script. */
const sessionGardee = (compte) => {
  const fichier = `${DOSSIER}/session-${compte}.json`;
  const terrain = "/tmp/encave-terrain/app.pid";
  return existsSync(fichier) && existsSync(terrain) && statSync(fichier).mtimeMs > statSync(terrain).mtimeMs ? fichier : undefined;
};

/** Une page prête à l'emploi. `surface` : "telephone" (390 px, tactile) ou "ordinateur" (1280 px). `compte` : une clé de COMPTES, ou rien pour un visiteur. */
export async function ouvrir({ surface = "telephone", compte } = {}) {
  mkdirSync(DOSSIER, { recursive: true });
  const session = compte && sessionGardee(compte);
  const navigateur = await chromium.launch();
  const reglages = surface === "telephone" ? { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, hasTouch: true } : { viewport: { width: 1280, height: 800 } };
  const contexte = await navigateur.newContext({ ...reglages, storageState: session, locale: "fr-CH", timezoneId: "Europe/Zurich" });
  const page = await contexte.newPage();
  page.setDefaultTimeout(10_000);
  // Ce qu'un humain ne voit pas : erreurs de la console et réponses en échec. À lire à la fin de l'essai.
  const erreurs = [];
  page.on("pageerror", (e) => erreurs.push(`page : ${e.message}`));
  page.on("console", (m) => m.type() === "error" && erreurs.push(`console : ${m.text()}`));
  page.on("response", (r) => r.status() >= 400 && erreurs.push(`${r.status()} ${r.url()}`));
  // Une session gardée peut être morte (essai de déconnexion) : la cave renvoie alors à /connexion, juste après le chargement.
  const adresseEmail = page.getByLabel("Adresse e-mail");
  if (compte) {
    await page.goto(session ? `${CAVE}/compte` : `${ADRESSE}/connexion`);
    await page.getByRole("button", { name: "Se déconnecter" }).or(adresseEmail).first().waitFor();
  }
  if (compte && (await adresseEmail.isVisible())) {
    await adresseEmail.fill(COMPTES[compte]);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const code = (await page.getByText(/ton code est \d{3} \d{3}/).textContent()).match(/(\d{3}) (\d{3})/).slice(1).join("");
    await page.getByLabel("Chiffre 1 sur 6").fill(code);
    await page.waitForURL(/\/cave\//);
    await contexte.storageState({ path: `${DOSSIER}/session-${compte}.json` });
  }
  /** Capture dans /tmp/encave-verify/, et dit si la page déborde sur le côté. */
  const capture = async (nom) => {
    const chemin = `${DOSSIER}/${nom}.png`;
    await page.waitForTimeout(800); // les animations d'entrée sont finies
    // Le back-office défile dans .main, pas dans la page : on mesure là, et on agrandit la fenêtre le temps de la photo.
    const { cache, debord } = await page.evaluate(() => {
      const zones = [...document.querySelectorAll(".main, .connexion")];
      return {
        cache: Math.max(0, ...zones.map((z) => z.scrollHeight - z.clientHeight)),
        debord: Math.max(0, ...[document.documentElement, ...zones].map((z) => z.scrollWidth - z.clientWidth)),
      };
    });
    const taille = page.viewportSize();
    await page.setViewportSize({ width: taille.width, height: taille.height + cache });
    await page.screenshot({ path: chemin, fullPage: true });
    await page.setViewportSize(taille);
    console.log(`${chemin}${debord > 0 ? ` — DÉBORDE de ${debord} px` : ""}`);
  };
  return { navigateur, contexte, page, erreurs, capture };
}
