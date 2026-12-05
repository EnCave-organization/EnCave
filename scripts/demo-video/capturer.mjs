// Capture les vrais écrans de la cave de démonstration pour la vidéo « Voir une démo » (D-098).
// Usage : node scripts/demo-video/capturer.mjs [adresse de l'application, défaut http://localhost:3000]
// Écrit les images dans scripts/demo-video/film/captures/. Le film (HyperFrames) les anime ensuite.
// Le visiteur réserve vraiment : à lancer sur une application locale ou de test (mode essai, rien ne part),
// jamais sur une vraie cave.
import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const dossier = fileURLToPath(new URL("./film/captures/", import.meta.url));
await mkdir(dossier, { recursive: true });

const navigateur = await chromium.launch();
const telephone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 };

async function photo(page, nom) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${dossier}${nom}.png` });
  console.log(`capture : ${nom}`);
}

// 1. Le visiteur réserve, au téléphone, sur la page de la cave.
const visiteur = await navigateur.newPage({ ...telephone, extraHTTPHeaders: { "x-forwarded-for": "198.51.100.77" } });
await visiteur.goto(`${base}/r/trois-murets?lang=fr`);
await photo(visiteur, "v1-offres");
await visiteur.locator(".mod-offer").filter({ hasText: /Dégustation des cépages/ }).click();
await visiteur.locator(".mod-cal").waitFor();
// Une semaine plus tard, pour un créneau qui a de la place (le seed remplit aujourd'hui).
const jour = String(new Date(Date.now() + 7 * 86_400_000).getDate());
const lienJour = visiteur.locator(".mod-cal a").filter({ hasText: new RegExp(`^${jour}$`) });
if (await lienJour.count()) {
  await lienJour.first().click();
  await visiteur.waitForURL(new RegExp(`d=[0-9-]+${jour.padStart(2, "0")}`)).catch(() => {});
}
await photo(visiteur, "v2-jour");
const quinze = visiteur.locator("a.mod-time").filter({ hasText: "15:00" });
await ((await quinze.count()) ? quinze.first() : visiteur.locator("a.mod-time").first()).click();
await visiteur.locator("input[name=a]").waitFor();
await visiteur.locator("input[name=a]").fill("6");
await photo(visiteur, "v3-personnes");
await visiteur.locator("form button[type=submit]").click();
await visiteur.locator("input[name=nom]").waitFor();
await visiteur.getByLabel("Prénom et nom").fill("Julie Favre");
await visiteur.getByLabel("E-mail").fill("julie.favre@example.ch");
await photo(visiteur, "v4-coordonnees");
await visiteur.waitForTimeout(3_200); // Un humain ne valide pas en moins de 3 secondes (E5.8).
await visiteur.getByRole("button", { name: /^Réserver/ }).click();
await visiteur.getByRole("heading", { name: "C'est réservé" }).waitFor();
await photo(visiteur, "v5-reserve");

// 2. La cave, dans son back-office. La cave de démonstration affiche son code à l'écran (D-075).
async function connecter(page) {
  await page.goto(`${base}/connexion`);
  await page.getByLabel("Adresse e-mail").fill("claire@trois-murets.example");
  await page.getByRole("button", { name: "Recevoir un code" }).click();
  const texte = await page.getByText(/ton code est \d{3} \d{3}/).textContent();
  await page.getByLabel("Code reçu").fill(texte.match(/(\d{3}) (\d{3})/).slice(1).join(""));
  await page.getByRole("button", { name: "Entrer" }).click();
  await page.waitForURL(/\/cave\//);
}

const cave = await navigateur.newPage(telephone);
await connecter(cave);
await cave.goto(`${base}/cave/trois-murets/reservations?q=Julie`);
await cave.locator("a").filter({ hasText: "Julie Favre" }).first().click();
await cave.waitForURL(/\/reservations\/[^/]+$/);
await photo(cave, "c2-fiche");
await cave.goto(`${base}/cave/trois-murets/demandes`);
await photo(cave, "c3-demandes");
await cave.locator("a").filter({ hasText: "Anna Müller" }).first().click();
await cave.waitForURL(/\/demandes\/[^/]+$/);
await photo(cave, "c4-demande");
// La page entière : le film la fait défiler jusqu'à la réponse rédigée.
// La page défile dans un conteneur : on agrandit la fenêtre le temps de la capture.
await cave.setViewportSize({ width: 390, height: 2000 });
await photo(cave, "c5-demande-entiere");
await cave.setViewportSize(telephone.viewport);
await cave.goto(`${base}/cave/trois-murets/aujourdhui`);
await photo(cave, "c6-aujourdhui");

await navigateur.close();
