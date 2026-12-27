// Ouvre EnCave au téléphone (390 × 844) dans la cave fictive des Trois Murets, pour les captures de la vidéo du jour.
// Usage, dans un script jetable : const { page, photo, fermer } = await ouvrir({ dossier: "/tmp/vdj/captures" });
// Regarder et photographier seulement : les données du terrain sont fictives et jetables.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

/** Le terrain local (`scripts/terrain-essai.sh`, à lancer avant) : Trois Murets n'est plus sur encave.ch, et le dev demande la connexion Vercel (D-167). */
export const TERRAIN = "http://localhost:3100";

/** `cave: false` reste côté visiteur, sans connexion. La cave de démonstration affiche son code à l'écran (D-075). */
export async function ouvrir({ dossier, base = TERRAIN, cave = true }) {
  await mkdir(dossier, { recursive: true });
  const navigateur = await chromium.launch({ env: { ...process.env, LANGUAGE: "fr_CH", LC_ALL: "fr_CH.UTF-8" }, args: ["--lang=fr-CH"] }); // heures sur 24 h dans les champs
  const page = await navigateur.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, locale: "fr-CH", timezoneId: "Europe/Zurich" });
  page.setDefaultTimeout(15_000);
  if (cave) {
    await page.goto(`${base}/connexion`);
    await page.getByLabel("Adresse e-mail").fill("claire@trois-murets.example");
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const texte = await page.getByText(/ton code est \d{3} \d{3}/).textContent();
    await page.getByLabel("Chiffre 1 sur 6").fill(texte.match(/(\d{3}) (\d{3})/).slice(1).join("")); // l'envoi part seul au 6e chiffre
    await page.waitForURL(/\/cave\//);
  }
  const photo = async (nom) => {
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${dossier}/${nom}.png` });
  };
  return { page, photo, base, fermer: () => navigateur.close() };
}
