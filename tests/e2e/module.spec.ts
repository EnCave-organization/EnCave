import { expect, test, type Page } from "@playwright/test";
import { choisirCreneauLibre, creerOffreEnEtapes, jourOuvert } from "./aide-offre";

// Parcours E5 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px. Mode essai (D-064) : rien ne part.
// Chaque test réserve depuis sa propre adresse IP (en-tête de Vercel) : la limite par adresse se teste en base.
const R = "/r/trois-murets";
// Un autre site que celui d'EnCave : même machine, autre origine (le navigateur bloque un site public qui appelle localhost).
const SITE = "http://127.0.0.1:3000/site-de-la-cave-test";

test.describe.configure({ mode: "serial" });
// Un vrai site de cave est public : la protection de Chrome pour les adresses locales ne le concerne pas. Ici, tout est en local.
test.use({ launchOptions: { args: ["--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights"] } });
const marque = Date.now();
let ip = 0;

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `198.51.100.${(marque + ++ip) % 250}` });
});

async function sansDefilementHorizontal(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

/** Les quatre étapes, jusqu'au bouton de validation ; rend le temps passé. */
async function jusquAuxCoordonnees(page: Page, langue: string, offre: RegExp) {
  await page.goto(`${R}?lang=${langue}`);
  await sansDefilementHorizontal(page);
  await page.locator(".mod-offer").filter({ hasText: offre }).click();
  await expect(page.locator(".mod-cal")).toBeVisible();
  await sansDefilementHorizontal(page);
  await choisirCreneauLibre(page);
  await expect(page.locator("input[name=a]")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.locator("input[name=a]").fill("2");
  await page.locator("form button[type=submit]").click();
  await expect(page.locator("input[name=nom]")).toBeVisible();
  await sansDefilementHorizontal(page);
}

test("E5.3 — un visiteur francophone réserve en quatre étapes, en moins de 2 minutes", async ({ page }) => {
  const debut = Date.now();
  await jusquAuxCoordonnees(page, "fr", /Dégustation des cépages/);
  // Chaque étape porte son titre (passe de design du 5.12.2026).
  await expect(page.getByRole("heading", { level: 1, name: "Vos coordonnées" })).toBeVisible();
  await expect(page.getByText("La dégustation de vin est réservée aux personnes de 18 ans et plus.")).toBeVisible();
  await expect(page.getByLabel("Je veux bien recevoir des nouvelles de la cave, quelques fois par an.")).not.toBeChecked();
  // Le total montré part avec le formulaire : sans lui, un prix changé entre-temps ne serait plus signalé.
  await expect(page.locator("input[name=total]")).toHaveValue(/^[1-9]\d*$/);
  await page.getByLabel("Prénom et nom").fill(`TEST module ${marque}`);
  await page.getByLabel("E-mail").fill(`module-${marque}@example.com`);
  // Un humain ne valide pas en moins de 3 secondes (réglage de la cave, E5.8).
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: /^Réserver/ }).click();
  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible();
  expect(Date.now() - debut).toBeLessThan(120_000);
  await sansDefilementHorizontal(page);
});

/** Chaque parcours de retour dispose de sa propre capacité, même en exécution parallèle. */
async function coordonneesPourRetour(page: Page, cas: string) {
  const date = jourOuvert(35);
  const heure = "14:30";
  const offre = await creerOffreEnEtapes(page, "/cave/trois-murets", {
    titre: `Retour ${cas} ${marque}`, dates: [{ date, heure }],
  });
  const choix = new URLSearchParams({ lang: "fr", offre, mois: date.slice(0, 7), date, heure, a: "2" });
  await page.goto(`${R}?${choix}`);
  await expect(page.locator("input[name=a]").filter({ visible: true })).toHaveValue("2");
  await page.locator("form button[type=submit]").filter({ visible: true }).click();
  await expect(page.getByRole("heading", { name: "Vos coordonnées" }).filter({ visible: true })).toBeVisible();
  await sansDefilementHorizontal(page);
}

test("E5.3 — retour aux coordonnées et second envoi retrouvent la même réservation", async ({ page }) => {
  await coordonneesPourRetour(page, "identique");
  async function envoyer() {
    await expect(page.getByRole("heading", { name: "Vos coordonnées" }).filter({ visible: true })).toBeVisible();
    await page.getByLabel("Prénom et nom").filter({ visible: true }).fill(`TEST retour ${marque}`);
    await page.getByLabel("E-mail").filter({ visible: true }).fill(`retour-${marque}@example.com`);
    await page.getByRole("button", { name: /^Réserver/ }).filter({ visible: true }).click();
    await expect(page.getByRole("heading", { name: "C'est réservé" }).filter({ visible: true })).toBeVisible({ timeout: 15_000 });
  }
  await envoyer();
  const confirmation = page.url();
  expect(confirmation).toMatch(/\/merci\/[^?]+/);
  await page.goBack();
  await envoyer();
  await expect(page).toHaveURL(confirmation);
});

test("E5.3 — retour puis autre nom et autre e-mail donnent deux confirmations distinctes", async ({ page }) => {
  await coordonneesPourRetour(page, "autre visiteur");
  async function reserverPour(nom: string) {
    await expect(page.getByRole("heading", { name: "Vos coordonnées" }).filter({ visible: true })).toBeVisible();
    await page.getByLabel("Prénom et nom").filter({ visible: true }).fill(`TEST ${nom} ${marque}`);
    await page.getByLabel("E-mail").filter({ visible: true }).fill(`${nom.toLowerCase()}-${marque}@example.com`);
    await page.getByRole("button", { name: /^Réserver/ }).filter({ visible: true }).click();
    await expect(page.getByRole("heading", { name: "C'est réservé" }).filter({ visible: true })).toBeVisible({ timeout: 15_000 });
    await expect(page).toHaveURL(/\/merci\/[^?]+/);
    return page.url();
  }
  const anna = await reserverPour("Anna");
  await page.goBack();
  expect(await reserverPour("Bruno")).not.toBe(anna);
  for (const nom of ["Anna", "Bruno"]) {
    const recherche = `TEST ${nom} ${marque}`;
    await page.goto("/cave/trois-murets/reservations?q=" + encodeURIComponent(recherche));
    await expect(page.getByRole("button", { name: /^Filtrer par date/ }).filter({ visible: true })).toBeVisible();
    await expect(page.getByRole("link", { name: recherche }).filter({ visible: true })).toHaveCount(1);
  }
});

test("E5.4 — en allemand, aucun mot français de l'interface", async ({ page }) => {
  await jusquAuxCoordonnees(page, "de", /Degustation der einheimischen/);
  const texte = await page.locator(".mod").innerText();
  for (const mot of ["Réserver", "Coordonnées", "Annulation", "personnes", "Retour"]) expect(texte).not.toContain(mot);
  await expect(page.getByText("Die Weindegustation ist Personen ab 18 Jahren vorbehalten.")).toBeVisible();
  await page.getByLabel("Vor- und Nachname").fill(`TEST Modul ${marque}`);
  await page.getByLabel("E-Mail").fill(`modul-${marque}@example.com`);
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: /^Buchen/ }).click();
  await expect(page.getByRole("heading", { name: "Ihre Buchung ist bestätigt" })).toBeVisible();
});

test("E5.8 — un visiteur très rapide (remplissage automatique) n'est pas refusé ; après un refus, il ne retape rien", async ({ page }) => {
  await jusquAuxCoordonnees(page, "fr", /Dégustation des cépages/);
  // Un nom vide (des espaces) : refusé par le serveur, l'e-mail revient dans le formulaire.
  await page.getByLabel("Prénom et nom").fill("   ");
  await page.getByLabel("E-mail").fill(`rapide-${marque}@example.com`);
  await page.getByRole("button", { name: /^Réserver/ }).click();
  await expect(page.locator(".mod [role=alert]")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel("E-mail")).toHaveValue(`rapide-${marque}@example.com`);
  // Envoyé tout de suite, sans attendre les 3 secondes : le serveur patiente, le visiteur passe.
  await page.getByLabel("Prénom et nom").fill(`TEST rapide ${marque}`);
  await page.getByRole("button", { name: /^Réserver/ }).click();
  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible({ timeout: 15_000 });
});

test("E8.2 — le paiement du module intégré ouvre la confirmation en pleine page", async ({ page, baseURL }) => {
  await page.route(SITE, (route) => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html lang="fr"><body><script src="${baseURL}/module.js" data-cave="trois-murets" data-forme="calendrier"></script></body></html>`,
  }));
  await page.goto(SITE);
  const cadre = page.frameLocator("iframe");
  await cadre.locator(".mod-offer").filter({ hasText: /Soirée raclette/ }).click();
  await cadre.locator("a.mod-time").first().click();
  await cadre.locator("input[name=a]").fill("2");
  await cadre.locator("form button[type=submit]").click();
  await cadre.getByLabel("Prénom et nom").fill(`TEST cadre ${marque}`);
  await cadre.getByLabel("E-mail").fill(`cadre-${marque}@example.com`);
  await cadre.getByRole("button", { name: "Payer · 130 CHF" }).click();
  await cadre.getByRole("button", { name: "Payer avec TWINT" }).click();
  await expect(page).toHaveURL(/\/r\/trois-murets\/merci\/[^?]+\?lang=fr$/);
  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible();
});

test("E5.3 — la réservation du visiteur arrive dans le back-office", async ({ page }) => {
  await page.goto("/cave/trois-murets/reservations?q=TEST%20module");
  await expect(page.getByText(`TEST module ${marque}`).first()).toBeVisible();
});

test("E5.1 et E5.2 — le code à coller sur un autre site : le bouton ouvre la réservation dans une fenêtre", async ({ page, baseURL }) => {
  await page.goto("/cave/trois-murets/reglages/site");
  const code = await page.locator(".snippet code").first().innerText();
  expect(code).toContain('data-cave="trois-murets"');
  // Une page d'un autre site, qui charge le code de la cave (adresse de test : EnCave tourne sur localhost).
  await page.route(SITE, (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="de"><body><h1>Weingut</h1>${code.replace(/https?:\/\/[^/]+/, baseURL!)}</body></html>` }));
  await page.goto(SITE);
  const bouton = page.getByRole("button", { name: "Buchen" });
  await expect(bouton).toBeVisible();
  await bouton.click();
  const cadre = page.frameLocator("dialog iframe");
  await expect(cadre.getByRole("heading", { name: "Was möchten Sie erleben?" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).not.toBeVisible();
});

test("E5.1 — le bouton s'aligne sur le texte dans un thème WordPress à colonne centrée", async ({ page, baseURL }) => {
  // La règle des thèmes à blocs (vue sur WordPress 7.2) : une largeur et des marges automatiques sur chaque enfant direct.
  await page.setViewportSize({ width: 1280, height: 800 });
  const theme = "main > * { max-width: 645px; margin-left: auto !important; margin-right: auto !important; }";
  await page.route(SITE, (r) =>
    r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="fr"><head><style>${theme}</style></head><body><main><p>Venez déguster.</p><script src="${baseURL}/module.js" data-cave="trois-murets" async></script></main></body></html>` }),
  );
  await page.goto(SITE);
  const bouton = await page.getByRole("button", { name: "Réserver" }).boundingBox();
  const texte = await page.locator("main p").boundingBox();
  expect(Math.abs(bouton!.x - texte!.x)).toBeLessThan(2);
});

test("E5.2 — le calendrier dans la page grandit avec le module", async ({ page, baseURL }) => {
  await page.route(SITE, (r) =>
    r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="fr"><body><script src="${baseURL}/module.js" data-cave="trois-murets" data-forme="calendrier" async></script></body></html>` }),
  );
  await page.goto(SITE);
  const cadre = page.locator("iframe");
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Que souhaitez-vous faire ?" })).toBeVisible();
  await expect.poll(async () => (await cadre.boundingBox())?.height ?? 0).toBeGreaterThan(600);
  // À chaque étape, le cadre prend la hauteur du module : ni coupé, ni grand blanc dessous.
  const ecart = async () => {
    const h = (await cadre.boundingBox())?.height ?? 0;
    const contenu = await page.frameLocator("iframe").locator("main.hpage[lang]").evaluate((e) => (e as HTMLElement).offsetTop + e.getBoundingClientRect().height);
    return Math.abs(h - contenu);
  };
  await expect.poll(ecart).toBeLessThan(4);
  await page.frameLocator("iframe").locator(".mod-offer").filter({ hasText: /Dégustation des cépages/ }).click();
  await expect(page.frameLocator("iframe").locator(".mod-cal")).toBeVisible();
  await expect.poll(ecart).toBeLessThan(4);
});

test("E5.5 — la couleur de la cave habille la page ; le back-office refuse d'être encadré", async ({ page, request }) => {
  await page.goto(R);
  const couleur = await page.locator(".hpage[lang]").evaluate((e) => getComputedStyle(e).getPropertyValue("--mod").trim());
  expect(couleur).toMatch(/^#[0-9a-f]{6}$/i);
  const r = await request.get(R);
  expect(r.headers()["content-security-policy"]).toBe("frame-ancestors *");
  const c = await request.get("/cave/trois-murets/offres");
  expect(c.headers()["x-frame-options"]).toBe("SAMEORIGIN");
});

test("retour de Sam 7.4 — 41 personnes : le message de limite se pose sous le champ, rien ne se décale (390 px)", async ({ page }) => {
  await page.goto(`${R}?lang=fr`);
  await page.locator(".mod-offer").filter({ hasText: /Soirée raclette/ }).click();
  await expect(page.locator(".mod-cal")).toBeVisible();
  await page.locator("a.mod-time").first().click();
  const champ = page.locator("input[name=a]");
  await expect(champ).toBeVisible();
  const avant = await champ.boundingBox();
  await champ.fill("41");
  await page.locator("form button[type=submit]").click();
  const message = page.locator(".mod-line .ec-erreur-champ");
  await expect(message).toBeVisible();
  const apres = await champ.boundingBox();
  const m = await message.boundingBox();
  // Le champ n'a pas bougé ; le message est en dessous, pas à droite.
  expect(Math.abs((apres?.x ?? 0) - (avant?.x ?? 0))).toBeLessThan(2);
  expect(m!.y).toBeGreaterThan(apres!.y + apres!.height - 2);
  await sansDefilementHorizontal(page);
});

test("retour de Sam 7.1 — changer de langue sur « C'est réservé » reste sur la réservation, sans retour au début", async ({ page }) => {
  await jusquAuxCoordonnees(page, "fr", /Dégustation des cépages/);
  await page.getByLabel("Prénom et nom").fill(`TEST langue ${marque}`);
  await page.getByLabel("E-mail").fill(`langue-${marque}@example.com`);
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: /^Réserver/ }).click();
  await expect(page.getByRole("heading", { name: "C'est réservé" })).toBeVisible();
  await page.getByRole("link", { name: "DE", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Ihre Buchung ist bestätigt" })).toBeVisible();
  await expect(page).toHaveURL(/\/merci\//);
});

test("retour de Sam 7.1 — changer de langue à l'étape des personnes garde l'étape et le nombre choisi", async ({ page }) => {
  await page.goto(`${R}?lang=fr`);
  await page.locator(".mod-offer").filter({ hasText: /Dégustation des cépages/ }).click();
  await page.locator("a.mod-time").first().click();
  await page.locator("input[name=a]").fill("3");
  await page.getByRole("link", { name: "DE", exact: true }).click();
  await expect(page.getByText("Erwachsene")).toBeVisible();
  await expect(page.locator("input[name=a]")).toHaveValue("3");
});

test("retour de Sam 7.1a — la page défile quand elle dépasse l'écran (390 × 700 et 1280 × 720)", async ({ page }) => {
  for (const [largeur, hauteur] of [[390, 700], [1280, 720]]) {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(`${R}?lang=fr`);
    await expect(page.locator(".mod-offer").first()).toBeVisible();
    expect(await page.evaluate(() => document.scrollingElement!.scrollHeight)).toBeGreaterThan(hauteur);
    // À la molette, comme un visiteur : la page descend.
    await page.mouse.move(largeur / 2, hauteur / 2);
    await page.mouse.wheel(0, 400);
    await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollTop)).toBeGreaterThan(100);
  }
});

test("retour de Sam 7.1a — la barre d'étapes : les étapes faites se rouvrent avec les choix gardés, les étapes à venir ne se touchent pas", async ({ page }) => {
  await page.goto(`${R}?lang=fr`);
  await expect(page.locator(".mod-steps a")).toHaveCount(0);
  await page.locator(".mod-offer").filter({ hasText: /Dégustation des cépages/ }).click();
  await expect(page.locator(".mod-cal")).toBeVisible();
  await expect(page.locator(".mod-steps a")).toHaveCount(1);
  await choisirCreneauLibre(page, "derniere");
  await expect(page.locator("input[name=a]")).toBeVisible();
  await expect(page.locator(".mod-steps a")).toHaveCount(2);
  await page.locator("input[name=a]").fill("3");
  await page.locator("form button[type=submit]").click();
  await expect(page.locator("input[name=nom]")).toBeVisible();
  // Trois étapes faites, la quatrième est l'étape courante : rien après elle à toucher.
  await expect(page.locator(".mod-steps a")).toHaveCount(3);
  // Retour à la date : le jour et l'heure choisis restent marqués.
  await page.getByRole("link", { name: /Revenir à l'étape : Date/ }).click();
  await expect(page.locator(".mod-cal")).toBeVisible();
  await expect(page.locator("a.mod-time.is-on")).toHaveCount(1);
  await expect(page.locator(".mod-day.is-on")).toHaveCount(1);
  // On reprend avec la même heure : le nombre de personnes choisi n'est pas perdu.
  await page.locator("a.mod-time.is-on").click();
  await expect(page.locator("input[name=a]")).toHaveValue("3");
  // Retour à l'offre : la liste, avec l'offre choisie marquée ; la reprendre garde tout.
  await page.getByRole("link", { name: /Revenir à l'étape : Offre/ }).click();
  await expect(page.locator(".mod-offer.is-on")).toHaveCount(1);
  await page.locator(".mod-offer.is-on").click();
  await expect(page.locator("input[name=a]")).toHaveValue("3");
});

test("D-091 — en allemand, les options se lisent en allemand", async ({ page }) => {
  await page.goto(`${R}?lang=de`);
  await page.locator(".mod-offer").filter({ hasText: /Degustation der einheimischen/ }).click();
  await page.locator("a.mod-time").first().click();
  await expect(page.getByText("Walliser Plättli")).toBeVisible();
  await expect(page.getByText("Planchette valaisanne")).toHaveCount(0);
});

test("TWINT — les mentions légales et conditions de la cave, en allemand, depuis le pied de la page", async ({ page }) => {
  await page.goto(`${R}?lang=de`);
  await page.getByRole("link", { name: "Impressum und Bedingungen" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Impressum und Buchungsbedingungen" })).toBeVisible();
  await expect(page).toHaveTitle(/^Impressum und Buchungsbedingungen · /);
  const texte = await page.locator(".mod-conditions").innerText();
  expect(texte).toContain("Schweizer Franken (CHF)");
  expect(texte).toContain("1926 Fully");
  for (const mot of ["Annulation", "Réservation", "Paiement", "Adresse :"]) expect(texte).not.toContain(mot);
  await sansDefilementHorizontal(page);
});

test("la confidentialité : au pied de la page en trois langues, et dans un nouvel onglet aux coordonnées, sans perdre la saisie", async ({ page }) => {
  for (const [langue, lien, titre] of [["de", "Datenschutz", "Datenschutzerklärung"], ["en", "Privacy", "Privacy policy"], ["fr", "Confidentialité", "Politique de confidentialité"]]) {
    await page.goto(`${R}?lang=${langue}`);
    await page.getByRole("link", { name: lien, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`^${titre} · `));
    await sansDefilementHorizontal(page);
  }
  // Le plus long des titres, sur un petit téléphone.
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`${R}/confidentialite?lang=de`);
  await expect(page.getByRole("heading", { level: 1, name: "Datenschutzerklärung" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 390, height: 844 });
  await jusquAuxCoordonnees(page, "de", /Degustation der einheimischen/);
  await page.locator("input[name=nom]").fill("Anna Müller");
  const [onglet] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "Datenschutz", exact: true }).click()]);
  await expect(onglet.getByRole("heading", { level: 1, name: "Datenschutzerklärung" })).toBeVisible();
  await expect(page.locator("input[name=nom]")).toHaveValue("Anna Müller");
});

test("D-091 — une demande en ligne se confirme d'un geste depuis la liste « À traiter »", async ({ page }) => {
  const nom = `TEST demande ${marque}`;
  await page.goto(`${R}?lang=fr`);
  await page.locator(".mod-offer").filter({ hasText: /Visite des vignes/ }).click();
  // Le dernier jour libre du mois : les premiers créneaux peuvent être pris par les autres parcours.
  await page.locator("a.mod-day:not(.is-full)").last().click();
  await page.locator("a.mod-time").first().click();
  await page.locator("input[name=a]").fill("4");
  await page.locator("form button[type=submit]").click();
  await page.getByLabel("Prénom et nom").fill(nom);
  await page.getByLabel("E-mail").fill(`demande-${marque}@example.com`);
  await page.waitForTimeout(3_200);
  await page.getByRole("button", { name: /^(Réserver|Envoyer)/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Demande envoyée" })).toBeVisible();

  await page.goto("/cave/trois-murets/reservations?f=traiter");
  const ligne = page.locator("li", { has: page.getByRole("link", { name: nom }) });
  // Le filtre par date se voit au téléphone (il était caché par la règle des pastilles).
  await expect(page.getByRole("button", { name: /^Filtrer par date/ })).toBeVisible();
  await expect(ligne.getByRole("link", { name: "Refuser" })).toHaveAttribute("href", /\/annuler\?refus=1/);
  await ligne.getByRole("button", { name: "Confirmer" }).click();
  await expect(page).toHaveURL(/f=traiter/);
  await expect(page.getByText("Réservation confirmée. Aucun message n'est envoyé au visiteur.")).toBeVisible();
  await expect(page.getByRole("link", { name: nom })).toHaveCount(0);
  await sansDefilementHorizontal(page);
});

test("le retour du navigateur garde les personnes et les options", async ({ page }) => {
  await page.goto(R + "?lang=fr");
  await page.locator(".mod-offer:visible").filter({ hasText: /Dégustation des cépages/ }).click();
  await choisirCreneauLibre(page, "derniere");
  const champs = page.locator('input[type=number]:visible');
  await expect(champs.first()).toBeVisible();
  const valeurs = ["3", "1", "1"];
  for (const [i, valeur] of valeurs.entries()) await champs.nth(i).fill(valeur);
  await page.locator("form button[type=submit]:visible").click();
  await expect(page.locator("input[name=nom]:visible")).toBeVisible();
  const etapes = page.locator("a.mod-seg:visible");
  await expect(etapes).toHaveCount(3);
  for (const lien of await etapes.all()) expect((await lien.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.goBack();
  for (const [i, valeur] of valeurs.entries()) await expect(champs.nth(i)).toHaveValue(valeur);
});
