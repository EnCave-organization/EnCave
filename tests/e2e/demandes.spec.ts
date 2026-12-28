import { Pool } from "pg";
import { expect, test, type Page } from "@playwright/test";

// Parcours E6 sur la cave de démonstration, à 390 px. Sans clé OpenRouter (CI), l'assistant ne peut pas lire :
// le message passe « à traiter à la main », et c'est ce parcours qu'on vérifie de bout en bout.
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

/** Tapé avant que React ait repris le champ, le texte se mélange au brouillon affiché : un humain n'est jamais si rapide, l'essai si. */
const champPret = (page: Page) =>
  page.waitForFunction(() => Object.keys(document.querySelector("textarea[name=reponse]") ?? {}).some((k) => k.startsWith("__react")));

test.describe("E6 — Demandes et assistant", () => {
  test("la boîte de réception s'ouvre depuis l'onglet, sans débordement", async ({ page }) => {
    await page.goto(`${CAVE}/reservations`);
    await page.getByRole("navigation", { name: "Menu" }).last().getByRole("link", { name: /Demandes/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Demandes" })).toBeVisible();
    await expect(page.getByText(/sans rapport avec une réservation cette semaine/)).toBeVisible();
    await sansDefilementHorizontal(page);
  });

  test("un message collé arrive, la cave répond en français et la réponse part (mode essai)", async ({ page }) => {
    const nom = `Essai ${Date.now()}`;
    await page.goto(`${CAVE}/demandes`);
    await page.getByText("Coller un message reçu").click();
    await page.getByLabel("De", { exact: true }).fill(nom);
    await page.getByLabel("E-mail ou téléphone").fill(`essai-${Date.now()}@example.com`);
    await page.getByLabel("Message", { exact: true }).fill("Bonjour, avez-vous un parking pour un camping-car ?");
    await page.getByRole("button", { name: "Lire le message" }).click();
    await expect(page.getByRole("heading", { level: 2, name: nom })).toBeVisible();
    await expect(page.locator(".ib-detail").getByText("À traiter à la main")).toBeVisible();
    await sansDefilementHorizontal(page);
    await page.getByLabel("Ta réponse").fill("Bonjour, oui, il y a de la place devant le caveau.");
    await page.getByRole("button", { name: "Envoyer la réponse" }).click();
    // Refonte : la réponse partie, on revient à la liste ; le message propose de rouvrir la demande.
    await expect(page.getByText("Réponse validée. Mode essai : elle est prête, mais rien ne part.")).toBeVisible();
    await expect(page).toHaveURL(/\/demandes\?/);
    await page.goto(`${CAVE}/demandes?f=traitees`);
    await page.getByRole("link", { name: nom }).click();
    await expect(page.getByText(/Validée par Claire/)).toBeVisible();
  });

  test("classer une demande sans répondre", async ({ page }) => {
    const nom = `Classer ${Date.now()}`;
    await page.goto(`${CAVE}/demandes`);
    await page.getByText("Coller un message reçu").click();
    await page.getByLabel("De", { exact: true }).fill(nom);
    await page.getByLabel("E-mail ou téléphone").fill("+41790000001");
    await page.getByText("WhatsApp", { exact: true }).click();
    await page.getByLabel("Message", { exact: true }).fill("Salut, c'est ouvert dimanche ?");
    await page.getByRole("button", { name: "Lire le message" }).click();
    await expect(page.getByRole("heading", { level: 2, name: nom })).toBeVisible();
    await page.getByRole("button", { name: "Classer sans répondre" }).click();
    await expect(page.getByText("Demande classée sans réponse.")).toBeVisible();
    await expect(page.getByRole("link", { name: nom })).toHaveCount(0);
  });

  test("l'assistant sans IA : il le dit, la question reste, et la conversation survit à un autre écran", async ({ page }) => {
    await page.goto(`${CAVE}/assistant`);
    await page.getByRole("button", { name: "On a des réservations bientôt ?" }).click();
    await expect(page.locator(".chat-ai").nth(1)).toContainText("Je n'arrive pas à répondre pour l'instant");
    await sansDefilementHorizontal(page);
    await page.getByRole("navigation", { name: "Menu" }).last().getByRole("link", { name: /Demandes/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Demandes" })).toBeVisible();
    await page.goBack();
    await expect(page.locator(".chat-me")).toContainText("On a des réservations bientôt ?");
    await page.getByRole("button", { name: "Nouvelle conversation" }).click();
    await expect(page.locator(".chat-me")).toHaveCount(0);
  });

  test("couper l'assistant : la boîte le dit, puis on le remet", async ({ page }) => {
    await page.goto(`${CAVE}/reglages/assistant`);
    await page.getByText("Coupé", { exact: true }).click();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages de l'assistant enregistrés.")).toBeVisible();
    await page.goto(`${CAVE}/demandes`);
    await expect(page.getByText("L'assistant est coupé")).toBeVisible();
    await page.goto(`${CAVE}/reglages/assistant`);
    await page.getByText("En service", { exact: true }).click();
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages de l'assistant enregistrés.")).toBeVisible();
  });
});

for (const francais of [null, "Bonjour, samedi à 10:00."]) test(`une proposition passée doit être réécrite avant envoi, ${francais ? "avec" : "sans"} lecture en français`, async ({ page }) => {
  const base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  const id = crypto.randomUUID();
  try {
    await base.query(`insert into demandes (id, cave_id, canal, expediteur_contact, texte, etat, langue, reponse, reponse_fr, creneaux)
      select $1, id, 'email', 'exemple@example.org', 'Samstag?', 'brouillon', 'de', 'Samstag', $3, $2
      from caves where slug = 'trois-murets'`, [id, JSON.stringify([{ date: "2020-01-01", heure: "10:00", restantes: 12 }]), francais]);
    await page.goto(CAVE + "/demandes/" + id);
    await expect(page.getByText(/La date proposée est passée/)).toBeVisible();
    await expect(page.getByText(francais ?? "Traduction non disponible")).toBeVisible();
    await expect(page.getByText("Brouillon de l'assistant")).toBeVisible();
    await expect(page.getByRole("button", { name: "Envoyer la réponse" })).toHaveCount(0);
    // La cave repart d'une page blanche : l'ancienne date ne revient pas dans sa réponse.
    await page.getByRole("link", { name: "Écrire moi-même" }).click();
    await expect(page.getByRole("textbox", { name: "Ta réponse" })).toHaveValue("");
  } finally {
    await base.query("delete from demandes where id = $1", [id]);
    await base.end();
  }
});

test("deux écrans sur la même demande : l'ancien brouillon ne part pas, la dernière version s'affiche", async ({ page }) => {
  const base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  const id = crypto.randomUUID();
  try {
    await base.query(`insert into demandes (id, cave_id, canal, expediteur_contact, texte, etat, langue, reponse, reponse_fr)
      select $1, id, 'email', 'exemple@example.org', 'Parkplatz?', 'brouillon', 'de', 'Ja, ein Parkplatz.', 'Oui, un parking.'
      from caves where slug = 'trois-murets'`, [id]);
    await page.goto(CAVE + "/demandes/" + id);
    const reponse = page.getByLabel("Réponse au visiteur");
    await champPret(page);
    await reponse.fill("Ja, zwei Parkplätze.");
    // Un collègue réécrit la réponse depuis son téléphone.
    await base.query("update demandes set reponse = 'Nein, leider nicht.', reponse_fr = 'Non, désolé.' where id = $1", [id]);
    await page.getByRole("button", { name: "Envoyer la réponse" }).click();
    await expect(page.getByText(/Cette demande a changé entre-temps/)).toBeVisible();
    // Le texte tapé reste, à copier ; « Rouvrir la demande » montre celui du collègue.
    await expect(reponse).toHaveValue("Ja, zwei Parkplätze.");
    await expect(page.getByRole("button", { name: "Copier mon texte" })).toBeVisible();
    await sansDefilementHorizontal(page);
    expect((await base.query("select etat, envoi from demandes where id = $1", [id])).rows[0]).toEqual({ etat: "brouillon", envoi: null });
    await page.getByRole("link", { name: "Rouvrir la demande" }).click();
    await expect(reponse).toHaveValue("Nein, leider nicht.");
    expect((await base.query("select etat, envoi from demandes where id = $1", [id])).rows[0]).toEqual({ etat: "brouillon", envoi: null });
    await page.getByRole("button", { name: "Envoyer la réponse" }).click();
    await expect(page.getByText("Réponse validée. Mode essai : elle est prête, mais rien ne part.")).toBeVisible();
    expect((await base.query("select reponse from demandes where id = $1", [id])).rows[0].reponse).toBe("Nein, leider nicht.");
  } finally {
    await base.query("delete from demandes where id = $1", [id]);
    await base.end();
  }
});

test("le réseau coupe pendant l'envoi : le texte reste, et le second essai part une seule fois", async ({ page, context }) => {
  const base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  const id = crypto.randomUUID();
  try {
    await base.query(`insert into demandes (id, cave_id, canal, expediteur_contact, texte, etat, langue)
      select $1, id, 'email', 'exemple@example.org', 'Un parking ?', 'a_la_main', 'fr' from caves where slug = 'trois-murets'`, [id]);
    await page.goto(CAVE + "/demandes/" + id);
    const reponse = page.getByRole("textbox", { name: "Ta réponse" });
    await champPret(page);
    await reponse.fill("Bonjour,\nOui, un parking.");
    await context.setOffline(true);
    await page.getByRole("button", { name: "Envoyer la réponse" }).click();
    await expect(page.getByText(/Le réseau a coupé/)).toBeVisible();
    await expect(reponse).toHaveValue("Bonjour,\nOui, un parking.");
    await context.setOffline(false);
    await page.getByRole("button", { name: "Envoyer la réponse" }).click();
    await expect(page.getByText("Réponse validée. Mode essai : elle est prête, mais rien ne part.")).toBeVisible();
    expect((await base.query("select etat, reponse from demandes where id = $1", [id])).rows[0]).toEqual({ etat: "repondue", reponse: "Bonjour,\nOui, un parking." });
  } finally {
    await base.query("delete from demandes where id = $1", [id]);
    await base.end();
  }
});

test("l'IA ne traduit pas (aucune clé) : la réponse en français reste dans le champ, et rien n'est enregistré", async ({ page }) => {
  const base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  const id = crypto.randomUUID();
  try {
    await base.query(`insert into demandes (id, cave_id, canal, expediteur_contact, texte, etat, langue)
      select $1, id, 'email', 'exemple@example.org', 'Parkplatz?', 'a_la_main', 'de' from caves where slug = 'trois-murets'`, [id]);
    await page.goto(CAVE + "/demandes/" + id);
    const reponse = page.getByRole("textbox", { name: "Ta réponse" });
    const refus = page.getByText(/Rien n'est parti et ton texte est toujours là/);
    // Deux échecs de suite : le deuxième garde le texte corrigé entre-temps, pas le premier.
    for (const texte of ["Bonjour,\nOui, un parking.", "Bonjour,\nOui, deux places."]) {
      await reponse.fill(texte);
      await page.getByRole("button", { name: "Traduire et relire" }).click();
      await expect(page.locator(".ec-voile")).toHaveCount(0);
      await expect(refus).toBeVisible();
      await expect(reponse).toHaveValue(texte);
    }
    await sansDefilementHorizontal(page);
    expect((await base.query("select etat, reponse, reponse_fr from demandes where id = $1", [id])).rows[0]).toEqual({ etat: "a_la_main", reponse: null, reponse_fr: null });
    await page.getByRole("button", { name: "Classer sans répondre" }).click();
    await expect(page.getByText("Demande classée sans réponse.")).toBeVisible();
  } finally {
    await base.query("delete from demandes where id = $1", [id]);
    await base.end();
  }
});
