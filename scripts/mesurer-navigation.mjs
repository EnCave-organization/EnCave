// Mesure le temps d'un changement de page dans l'application, à 390 px (règle .claude/rules/performance.md).
// Usage : node scripts/mesurer-navigation.mjs https://encave-ashen.vercel.app/cave/trois-murets/offres
// Ouvre la liste des offres, puis fait 4 allers-retours liste ↔ première offre et affiche chaque durée.
import { chromium } from "@playwright/test";

const adresse = process.argv[2];
if (!adresse) {
  console.error("Donne l'adresse de la liste des offres d'une cave.");
  process.exit(1);
}
const navigateur = await chromium.launch();
const page = await navigateur.newPage({ viewport: { width: 390, height: 844 } });
await page.goto(adresse);
await page.getByRole("heading", { level: 1, name: "Offres" }).waitFor();
const premiere = page.locator("a.cover").first();
const titre = (await premiere.innerText()).trim();
await page.waitForTimeout(1000);
const durees = [];
for (let i = 0; i < 4; i++) {
  let debut = Date.now();
  await page.locator("a.cover").first().click();
  await page.getByRole("heading", { level: 1, name: titre }).waitFor();
  durees.push(["offre", Date.now() - debut]);
  debut = Date.now();
  await page.getByRole("link", { name: "Offres" }).first().click();
  await page.getByRole("heading", { level: 1, name: "Offres" }).waitFor();
  durees.push(["liste", Date.now() - debut]);
}
await navigateur.close();
for (const [vers, ms] of durees) console.log(`→ ${vers.padEnd(5)} ${ms} ms`);
const tri = durees.map(([, ms]) => ms).sort((a, b) => a - b);
console.log(`médiane ${tri[Math.floor(tri.length / 2)]} ms (budget : 300 ms)`);
