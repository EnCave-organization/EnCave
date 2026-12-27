import { expect, test, type Page } from "@playwright/test";

// D-116 — La page de la cave : histoire, cépages, accès, langues, sous les offres de la page hébergée.
const R = "/r/trois-murets";

test("la page hébergée montre la cave sous ses offres, dans la langue du visiteur, et pas dans le cadre du site", async ({ page }) => {
  await page.goto(`${R}?lang=de`);
  const cave = page.getByRole("region", { name: "Die Kellerei" });
  await expect(cave).toBeVisible();
  await expect(cave).toContainText("Drei Trockenmauern");
  await expect(cave.getByRole("listitem").filter({ hasText: "Petite Arvine" })).toBeVisible();
  await expect(cave).toContainText("Mit dem Zug: Bahnhof Fully, 12 Min. zu Fuss.");
  await expect(cave).toContainText("Wir empfangen Sie auf Französisch, Deutsch und Englisch.");
  const d = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(d.knowsAbout).toContain("Cornalin");
  expect(d.description).toContain("Drei Trockenmauern");
  // La cave fictive ne sort jamais dans les moteurs ; chaque langue a son adresse canonique, sans les paramètres du parcours (D-162).
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/r\/trois-murets\?lang=de$/);
  await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute("href", /\/r\/trois-murets\?lang=fr$/);
  await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute("href", /\/r\/trois-murets$/);
  await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/r\/trois-murets\?lang=en$/);
  await expect(page).toHaveTitle(/ · Buchen$/);
  await page.goto(`${R}?lang=de&cadre=1`);
  await expect(page.getByRole("region", { name: "Die Kellerei" })).toHaveCount(0);
});

// D-162 — Google n'accepte ces balises que dans le <head> ; les paramètres du parcours et le cadre du site n'y passent jamais.
for (const robot of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "WhatsApp/2.23.20.0"]) {
  test(`un robot reçoit l'adresse canonique et les langues dans le <head> : ${robot}`, async ({ request }) => {
    const html = await (await request.get(`${R}?lang=de&etape=creneau&cadre=1`, { headers: { "user-agent": robot } })).text();
    const tete = html.slice(0, html.indexOf("</head>"));
    expect(tete).toMatch(/<link rel="canonical" href="[^"]*\/r\/trois-murets\?lang=de"/);
    for (const langue of ["fr", "de", "en", "x-default"]) expect(tete).toMatch(new RegExp(`hreflang="${langue}"`, "i"));
    expect(tete).toContain("Buchen</title>");
  });
}

test("l'adresse annoncée en français reste en français pour un navigateur allemand (D-162)", async ({ request }) => {
  const lire = async (adresse: string) => (await request.get(adresse, { headers: { "accept-language": "de-CH,de;q=0.9", "user-agent": "Googlebot/2.1" } })).text();
  expect(await lire(`${R}?lang=fr`)).toContain("Réserver</title>");
  expect(await lire(R)).toContain("Buchen</title>");
});

test("Réglages, Page de la cave : un cépage ajouté apparaît sur la page, puis se retire", async ({ page }) => {
  await page.goto("/cave/trois-murets/reglages/presentation");
  // Le formulaire s'envoie sans recharger : attendre que la page soit prête avant de taper.
  await page.waitForLoadState("networkidle");
  const cepages = page.getByLabel("Cépages");
  const avant = await cepages.inputValue();
  await cepages.fill(`${avant}, Syrah`);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Page enregistrée.")).toBeVisible();
  await page.goto(`${R}?lang=fr`);
  await expect(page.getByRole("region", { name: "La cave" }).getByRole("listitem").filter({ hasText: "Syrah" })).toBeVisible();
  await page.goto("/cave/trois-murets/reglages/presentation");
  // Le formulaire s'envoie sans recharger : attendre que la page soit prête avant de taper.
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Cépages").fill(avant);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Page enregistrée.")).toBeVisible();
});

test("Réglages, Page de la cave : une adresse qui n'en est pas une est refusée avec une phrase claire", async ({ page }) => {
  await page.goto("/cave/trois-murets/reglages/presentation");
  // Le formulaire s'envoie sans recharger : attendre que la page soit prête avant de taper.
  await page.waitForLoadState("networkidle");
  const histoire = page.getByLabel("En français");
  await histoire.fill("Un texte en cours d'écriture.");
  await page.getByLabel("Autres pages (Instagram, Facebook…)").fill("bonjour");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.locator(".banner[role=alert]")).toContainText("« bonjour » n'est pas une adresse web.");
  // Ce que la cave écrivait n'est pas perdu.
  await expect(histoire).toHaveValue("Un texte en cours d'écriture.");
});

// Le plus ancien des deux onglets n'écrase rien, garde ce qui est tapé et propose de recharger ; l'autre enregistre deux fois de suite.
for (const { nom, adresse, champ, enregistre } of [
  { nom: "la page de la cave", adresse: "/cave/trois-murets/reglages/presentation", champ: "En français", enregistre: "Page enregistrée." },
  { nom: "les mentions légales", adresse: "/cave/trois-murets/reglages/paiement", champ: "Tes conditions (facultatif)", enregistre: "Mentions enregistrées." },
  { nom: "les réglages des messages", adresse: "/cave/trois-murets/reglages/messages", champ: "Signature", enregistre: "Réglages enregistrés." },
  { nom: "un modèle de message", adresse: "/cave/trois-murets/reglages/messages/rappel/en", champ: "Sujet", enregistre: "Modèle enregistré." },
])
  test(`deux onglets sur ${nom} : l'ancien n'écrase rien`, async ({ page, context }) => {
    const ancien = await context.newPage();
    for (const p of [page, ancien]) {
      await p.goto(adresse);
      await p.waitForLoadState("networkidle");
    }
    const depart = await page.getByLabel(champ).inputValue();
    const enregistrer = async (p: Page, texte: string) => {
      await p.getByLabel(champ).fill(texte);
      await p.getByRole("button", { name: "Enregistrer", exact: true }).click();
    };
    await enregistrer(page, "Écrit dans le nouvel onglet");
    await expect(page.getByText(enregistre)).toBeVisible();
    await enregistrer(ancien, "Écrit dans le vieil onglet");
    await expect(ancien.getByText("Pas enregistré")).toBeInViewport();
    await expect(ancien.getByLabel(champ)).toHaveValue("Écrit dans le vieil onglet");
    await ancien.getByRole("link", { name: "Recharger la page" }).click();
    await expect(ancien.getByLabel(champ)).toHaveValue("Écrit dans le nouvel onglet");
    await expect(page.getByText(enregistre)).toBeHidden();
    await enregistrer(page, depart);
    await expect(page.getByText(enregistre)).toBeVisible();
    await page.reload();
    await expect(page.getByLabel(champ)).toHaveValue(depart);
  });

test("Réglages, Messages : un numéro refusé laisse toute la saisie à l'écran", async ({ page }) => {
  await page.goto("/cave/trois-murets/reglages/messages");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Signature").fill("Claire et Pierre");
  await page.getByText("Résumé de demain, chaque soir").click();
  await page.getByLabel("Téléphone").fill("027 55");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.locator(".banner[role=alert]")).toContainText("numéro");
  await expect(page.getByLabel("Téléphone")).toHaveValue("027 55");
  await expect(page.getByLabel("Signature")).toHaveValue("Claire et Pierre");
  await expect(page.getByRole("checkbox", { name: "Résumé de demain, chaque soir" })).not.toBeChecked();
});

test("Modèle de message : « Revenir au texte de départ » remet le champ à jour, deux fois de suite", async ({ page }) => {
  await page.goto("/cave/trois-murets/reglages/messages/devis/en");
  await page.waitForLoadState("networkidle");
  const sujet = page.getByLabel("Sujet");
  const depart = await sujet.inputValue();
  for (const texte of ["First", "Second"]) {
    await sujet.fill(texte);
    await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await page.getByRole("button", { name: "Revenir au texte de départ" }).click();
    await expect(sujet).toHaveValue(depart);
    await expect(page.getByRole("button", { name: "Revenir au texte de départ" })).toHaveCount(0);
  }
});
