import { deuxOnglets } from "./aide-onglets";
import { expect, test, type Page } from "@playwright/test";
import { creerOffreEnEtapes, jourOuvert } from "./aide-offre";

// Parcours E4 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
// Sans EMAILS_MODE, l'application est en mode essai (D-064) : rien ne part, tout est visible.
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

/** Une offre publiée en français seulement, à 11:00 et 16:00 tous les jours. */
async function offreReservable(page: Page, titre: string): Promise<string> {
  return creerOffreEnEtapes(page, CAVE, { titre, heures: ["11:00", "16:00"] });
}

const dansDixJours = () => jourOuvert(10);

let fiche = "";
const marque = Date.now();
const nom = `Katrin e2e ${marque}`;

test("confirmation en allemand : préparée, visible, et rien ne part en mode essai", async ({ page }) => {
  const offreId = await offreReservable(page, `Dégustation e2e ${marque}`);
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${dansDixJours()}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" });
  await form.getByRole("group", { name: "Prochaines dates" }).locator(`label:has(input[value="${dansDixJours()}|11:00"])`).click();
  await form.getByLabel("Nom").fill(nom);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(`katrin.${marque}@example.ch`);
  await form.getByText("DE", { exact: true }).click();
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  fiche = page.url().split("?")[0];
  // L'envoi se fait juste après la réponse : on recharge jusqu'à voir le résultat.
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("Mode essai : rien n'est parti · allemand")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByText("Mode essai : les messages sont préparés, aucun e-mail ne part.")).toBeVisible();
  await page.getByRole("link", { name: "Voir", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Ihre Buchung ist bestätigt" })).toBeVisible();
  const mail = page.frameLocator("iframe");
  await expect(mail.getByText(`Guten Tag ${nom},`)).toBeVisible();
  await expect(mail.getByText("Degustation", { exact: true })).toBeVisible();
  await expect(mail.getByText("Ändern oder stornieren")).toBeVisible();
  await expect(mail.getByText("Dégustation")).toHaveCount(0);
  await sansDefilementHorizontal(page);
});

test("le lieu de rendez-vous est dit en allemand quand la cave l'a traduit", async ({ page }) => {
  // La dégustation de démonstration a un lieu traduit et relu (seed). Mardi à samedi, 10:00 et 15:00.
  // Un jour du mardi au samedi dans au moins une semaine, hors des fermetures de la démo (fêtes, carnaval).
  let d = new Date(Date.now() + 7 * 86_400_000);
  const ferme = (x: string) => (x >= "2026-12-24" && x <= "2027-01-04") || (x >= "2027-02-15" && x <= "2027-02-21");
  while (d.getUTCDay() < 2 || ferme(d.toISOString().slice(0, 10))) d = new Date(d.getTime() + 86_400_000);
  await page.goto(`${CAVE}/reservations/nouvelle`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" });
  // La première offre publiée de la démo est proposée d'office.
  await expect(form.getByText("Dégustation des cépages autochtones").first()).toBeAttached();
  // Un jour au-delà des sept montrés : « Autre date » ouvre le calendrier.
  await form.getByRole("button", { name: "Autre date" }).click();
  const jour = page.locator(`dialog[open] [data-date="${d.toISOString().slice(0, 10)}"]`);
  for (let i = 0; i < 12 && !(await jour.count()); i++) await page.getByRole("button", { name: "Mois suivant" }).click();
  await jour.click();
  await form.locator(`label:has(input[value="${d.toISOString().slice(0, 10)}|15:00"])`).click();
  await form.getByLabel("Nom").fill(`Lieu e2e ${marque}`);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(`lieu.${marque}@example.ch`);
  await form.getByText("DE", { exact: true }).click();
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Lieu e2e ${marque}` })).toBeVisible();
  await expect(async () => {
    await page.reload();
    await expect(page.getByText("Mode essai : rien n'est parti · allemand")).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await page.getByRole("link", { name: "Voir", exact: true }).click();
  const mail = page.frameLocator("iframe");
  await expect(mail.getByText("Im Weinkeller, Chemin des Murets 3, 1926 Fully")).toBeVisible();
  await expect(mail.getByText(/À la cave, Chemin/)).toHaveCount(0);
});

test("retour de Sam 1.7 — sur « Voir ma réservation », changer l'heure demande d'abord une validation", async ({ page }) => {
  await page.goto(fiche);
  const lien = await page.getByRole("link", { name: "Page du visiteur" }).getAttribute("href");
  await page.goto(lien!);
  const heure = page.locator(".visiteur-heures a.ec-chip").first();
  await expect(heure).toBeVisible();
  await heure.click();
  // Rien n'est enregistré : une question, deux boutons.
  await expect(page.getByRole("heading", { name: /^Von .* auf .* wechseln\?$/ })).toBeVisible();
  await expect(page.getByText("Neue Uhrzeit gespeichert")).toHaveCount(0);
  await page.getByRole("link", { name: "Meine Uhrzeit behalten" }).click();
  await expect(page.locator(".visiteur-validation")).toHaveCount(0);
  await sansDefilementHorizontal(page);
  // Validée, l'heure change.
  await page.locator(".visiteur-heures a.ec-chip").first().click();
  await page.getByRole("button", { name: "Ja, Uhrzeit ändern" }).click();
  await expect(page.getByText(/^Neue Uhrzeit gespeichert/)).toBeVisible();
});

test("lien personnel : le visiteur annule en allemand, la cave le voit", async ({ page }) => {
  await page.goto(fiche);
  const lien = await page.getByRole("link", { name: "Page du visiteur" }).getAttribute("href");
  await page.goto(lien!);
  // Refonte 1.7 : « Ihre Buchung » passe en surtitre, le titre est l'offre.
  await expect(page.locator(".visiteur-surtitre")).toContainText("Ihre Buchung");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("main")).toHaveAttribute("lang", "de");
  await expect(page.getByText("Kostenlose Stornierung bis 24 Stunden vor dem Besuch.")).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.getByRole("link", { name: "Buchung stornieren" }).click();
  await page.getByRole("button", { name: "Ja, stornieren" }).click();
  await expect(page.getByText(/^Storniert\./)).toBeVisible();
  await expect(page.getByText("Diese Buchung wurde storniert.")).toBeVisible();
  await page.goto(fiche);
  await expect(page.getByText("Annulée par le visiteur").first()).toBeVisible();
  await expect(page.getByText("Annulation", { exact: true })).toBeVisible();
});

test("un lien inventé ne mène à rien", async ({ page }) => {
  const r = await page.goto(`/v/trois-murets/${"0".repeat(64)}`);
  await expect(page.getByText("Ihre Buchung")).toHaveCount(0);
  expect(r?.status()).toBeLessThan(500);
});

test("réglages : réécrire la confirmation en allemand, puis revenir au texte de départ", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/messages`);
  await expect(page.getByRole("heading", { level: 1, name: "Messages" })).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.getByRole("link", { name: "Confirmation, allemand" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Confirmation" })).toBeVisible();
  await page.getByLabel("Sujet").fill("Bis bald im Weinkeller");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Modèle enregistré.")).toBeVisible();
  await expect(page.frameLocator("iframe").getByRole("heading", { name: "Bis bald im Weinkeller" })).toBeVisible();
  await page.getByRole("button", { name: "Revenir au texte de départ" }).click();
  await expect(page.getByText("Texte de départ rétabli.")).toBeVisible();
  await expect(page.getByLabel("Sujet")).toHaveValue("Ihre Buchung ist bestätigt");
  await sansDefilementHorizontal(page);
});

test("E4.8 — le bilan du mois : coché par défaut, décoché il le reste, puis on le remet", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/messages`);
  const bilan = page.getByRole("checkbox", { name: "Bilan du mois, le 1er" });
  const enregistrer = async () => {
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByText("Réglages enregistrés.")).toBeVisible();
    await page.goto(`${CAVE}/reglages/messages`);
  };
  await expect(bilan).toBeVisible();
  await expect(bilan).toBeChecked();
  await sansDefilementHorizontal(page);
  await page.getByText("Bilan du mois, le 1er").click();
  await enregistrer();
  await expect(bilan).not.toBeChecked();
  // Les autres alertes ne bougent pas.
  await expect(page.getByRole("checkbox", { name: "Résumé de demain, chaque soir" })).toBeChecked();
  await page.getByText("Bilan du mois, le 1er").click();
  await enregistrer();
  await expect(bilan).toBeChecked();
});

// Tous les essais qui enregistrent Réglages, Messages vivent dans ce fichier : deux fichiers joués en même temps se refuseraient l'un l'autre.
test("réglages : le lien d'avis Google se colle une fois ; un lien faux est refusé", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/messages`);
  const champ = page.getByLabel("Lien pour laisser un avis Google");
  // Le navigateur refuse déjà ce qui n'est pas une adresse ; EnCave refuse en plus ce qui n'est pas https.
  await champ.fill("http://exemple.ch/avis");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).first().click();
  await expect(page.getByText(/Ce lien d'avis n'est pas valable/)).toBeVisible();
  await page.getByLabel("Lien pour laisser un avis Google").fill("https://g.page/r/trois-murets/review");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).first().click();
  await expect(page.getByText("Réglages enregistrés.")).toBeVisible();
  await expect(page.getByLabel("Lien pour laisser un avis Google")).toHaveValue("https://g.page/r/trois-murets/review");
});

for (const { nom, ...formulaire } of [
  { nom: "les réglages des messages", adresse: "/cave/trois-murets/reglages/messages", champ: "Signature", enregistre: "Réglages enregistrés." },
  { nom: "un modèle de message", adresse: "/cave/trois-murets/reglages/messages/rappel/en", champ: "Sujet", enregistre: "Modèle enregistré." },
])
  test(`deux onglets sur ${nom} : l'ancien n'écrase rien`, ({ page, context }) => deuxOnglets(page, context, formulaire));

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

test("« Revenir au texte de départ » sur un écran dépassé n'efface pas le texte enregistré ailleurs", async ({ page, context }) => {
  const adresse = "/cave/trois-murets/reglages/messages/annulation/en";
  const enregistrer = async (p: Page, sujet: string) => {
    await p.goto(adresse);
    await p.waitForLoadState("networkidle");
    await p.getByLabel("Sujet").fill(sujet);
    await p.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(p.getByText("Modèle enregistré.")).toBeVisible();
  };
  const ancien = await context.newPage();
  await enregistrer(ancien, "First");
  await enregistrer(page, "Second");
  const revenir = ancien.getByRole("button", { name: "Revenir au texte de départ" });
  await revenir.click();
  await expect(ancien.getByText(/Rien n'est effacé/)).toBeInViewport();
  await expect(ancien.getByLabel("Sujet")).toHaveValue("Second");
  // Un enregistrement réussi retire l'avertissement, même après un rechargement.
  await ancien.getByLabel("Sujet").fill("Fourth");
  await ancien.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(ancien.getByText("Modèle enregistré.")).toBeVisible();
  await expect(ancien.getByText(/Rien n'est effacé/)).toHaveCount(0);
  await ancien.reload();
  await expect(ancien.getByLabel("Sujet")).toHaveValue("Fourth");
  await expect(ancien.getByText(/Rien n'est effacé/)).toHaveCount(0);
  await revenir.click();
  await expect(ancien.getByText("Texte de départ rétabli.")).toBeVisible();
  // Le message du geste d'avant laisse la place au suivant.
  await ancien.getByLabel("Sujet").fill("Third");
  await ancien.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(ancien.getByText("Modèle enregistré.")).toBeVisible();
  await expect(ancien.getByText("Texte de départ rétabli.")).toHaveCount(0);
  await revenir.click();
  await expect(ancien.getByText("Texte de départ rétabli.")).toBeVisible();
});
