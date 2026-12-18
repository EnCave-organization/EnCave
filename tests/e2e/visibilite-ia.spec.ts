import { expect, test } from "@playwright/test";

// Pari 1 de la vision IA (H-33, H-34) : la page de réservation de la cave de démonstration, lisible par les assistants.
const R = "/r/trois-murets";

test("la page de réservation porte la cave et ses offres en schema.org, et renvoie vers son llms.txt", async ({ page }) => {
  await page.goto(`${R}?lang=fr`);
  const brut = await page.locator('script[type="application/ld+json"]').textContent();
  const d = JSON.parse(brut ?? "{}");
  expect(d["@type"]).toBe("Winery");
  expect(d.makesOffer.length).toBeGreaterThan(0);
  expect(d.makesOffer[0].url).toContain(`${R}?lang=fr&offre=`);
  await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", `${R}/llms.txt`);
  await expect(page).toHaveTitle(/ · Réserver/);
});

test("le llms.txt de la cave liste ses offres en direct, dans la langue demandée", async ({ request }) => {
  const fr = await request.get(`${R}/llms.txt?lang=fr`);
  expect(fr.status()).toBe(200);
  expect(fr.headers()["content-type"]).toContain("text/markdown");
  expect(fr.headers()["x-robots-tag"]).toBe("noindex");
  const t = await fr.text();
  expect(t).toMatch(/^# /);
  expect(t).toContain("## Offres");
  expect(t).toContain(`${R}?lang=fr&offre=`);
  const de = await (await request.get(`${R}/llms.txt?lang=de`)).text();
  expect(de).toContain("## Angebote");
  expect((await request.get("/r/cave-qui-n-existe-pas/llms.txt")).status()).toBe(404);
});

test("le llms.txt d'EnCave décrit le produit sans lister les caves", async ({ request }) => {
  const t = await (await request.get("/llms.txt")).text();
  expect(t).toContain("# EnCave");
  expect(t).toContain("/r/<cave>/llms.txt");
  expect(t).not.toContain("trois-murets");
});

test("H-34 : un visiteur envoyé par ChatGPT garde le nom de l'assistant jusqu'à sa réservation", async ({ page, context }) => {
  await page.goto(`${R}?utm_source=chatgpt.com`);
  const cookies = await context.cookies();
  expect(cookies.find((c) => c.name === "encave_origine")).toMatchObject({ value: "chatgpt", path: R, httpOnly: true });
});
