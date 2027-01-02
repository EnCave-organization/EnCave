import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Choisit une date (« AAAA-MM-JJ ») dans le calendrier maison du back-office (composants/selecteur-date.tsx) :
 * ouvre le champ nommé `libelle`, feuillette les mois jusqu'au jour, le touche.
 */
export async function choisirDate(page: Page, libelle: string, date: string) {
  await page.getByRole("button", { name: new RegExp(`^${libelle} :`) }).click();
  await toucherJour(page, date);
}

/** Tape une heure dans la feuille maison déjà ouverte (composants/selecteur-heure.tsx) et la valide. */
export async function taperHeure(page: Page, heure: string) {
  await page.locator("dialog[open]").getByRole("textbox").fill(heure);
  await page.getByRole("button", { name: `Choisir ${heure}` }).click();
  await expect(page.locator("dialog[open]")).toHaveCount(0);
}

/** Ajoute une heure régulière à une nouvelle offre. */
export async function ajouterHeure(page: Page, heure: string) {
  await page.getByRole("button", { name: "Ajouter une heure" }).click();
  await taperHeure(page, heure);
}

/** Choisit un jour dans le calendrier ouvert. */
async function toucherJour(page: Page, date: string) {
  const jour = page.locator(`dialog[open] [data-date="${date}"]`);
  for (let i = 0; i < 36 && !(await jour.count()); i++) await page.getByRole("button", { name: "Mois suivant" }).click();
  await jour.click();
}

/**
 * Refonte (D-088) : une nouvelle offre se saisit en six étapes, créneaux compris,
 * puis on revient à la liste des offres. Rend l'identifiant de l'offre (lien du message).
 */
export async function creerOffreEnEtapes(
  page: Page,
  cave: string,
  o: { titre: string; prix?: string; heures?: string[]; dates?: { date: string; heure: string }[]; publier?: boolean },
): Promise<string> {
  const continuer = () => page.getByRole("button", { name: "Continuer" }).click();
  await page.goto(`${cave}/offres/nouvelle`);
  await page.getByLabel("Titre", { exact: true }).fill(o.titre);
  await continuer();
  await expect(page.getByRole("heading", { name: "Le déroulement" })).toBeVisible();
  await continuer();
  await page.getByLabel("Prix en CHF, TVA incluse").fill(o.prix ?? "20");
  await continuer();
  await expect(page.getByRole("heading", { name: "Les créneaux" })).toBeVisible();
  for (const heure of o.heures ?? []) {
    // Aucun jour n'est coché d'avance : on les coche tous.
    await ajouterHeure(page, heure);
    for (const jour of ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]) {
      await page.getByRole("button", { name: `${jour} ${heure}` }).click();
    }
    await expect(page.getByRole("button", { name: `Lundi ${heure}` })).toHaveAttribute("aria-pressed", "true");
  }
  if (o.dates?.length) {
    await page.getByText("Dates précises", { exact: true }).click();
    for (const d of o.dates) {
      await page.getByRole("button", { name: "Ajouter une date" }).click();
      await toucherJour(page, d.date);
      await expect(page.locator("dialog[open]").getByRole("textbox")).toBeVisible();
      await taperHeure(page, d.heure);
    }
  }
  await continuer();
  await expect(page.getByRole("heading", { name: "Les règles" })).toBeVisible();
  await continuer();
  await expect(page.getByRole("heading", { name: "Relire et publier" })).toBeVisible();
  const publier = o.publier ?? true;
  await page.getByRole("button", { name: publier ? "Publier" : "Enregistrer le brouillon", exact: true }).click();
  await page.waitForURL(/\/offres\?/);
  const lien = page.locator(".ec-toast a");
  await expect(lien).toBeVisible();
  const href = (await lien.getAttribute("href"))!;
  return href.split("/offres/")[1];
}

/** Fermetures de la cave de démonstration (src/db/seed.ts) : fêtes de fin d'année et carnaval. */
const FERMETURES_DEMO: [string, string][] = [
  ["2026-12-24", "2027-01-04"],
  ["2027-02-15", "2027-02-21"],
];

/** Vrai si la cave de démonstration est fermée ce jour-là. */
export const estFerme = (jour: string): boolean => FERMETURES_DEMO.some(([du, au]) => jour >= du && jour <= au);

/** Le jour « AAAA-MM-JJ » dans `jours` jours, repoussé après les fermetures de la démo : sinon le test casse quand il tourne juste avant. */
export function jourOuvert(jours: number): string {
  let d = new Date(Date.now() + jours * 86_400_000).toISOString().slice(0, 10);
  for (const [du, au] of FERMETURES_DEMO) if (d >= du && d <= au) d = new Date(Date.parse(au) + 86_400_000).toISOString().slice(0, 10);
  return d;
}

/**
 * Le calendrier du visiteur, au dernier jour libre du mois suivant : 12 places par heure, aucune prise par la démonstration.
 * Le premier créneau, lui, dépend du jour et de l'heure du test : la démonstration en occupe déjà aujourd'hui une partie,
 * et chaque parcours qui réserve y prend deux places (échec constaté le 29.12.2026 : « Plus que 2 places »).
 * Un parcours qui ne réserve pas prend la dernière heure, et laisse la première à ceux qui réservent.
 */
export async function choisirCreneauLibre(page: Page, heure: "premiere" | "derniere" = "premiere") {
  const jours = page.locator("a.mod-day:not(.is-full)").filter({ visible: true });
  await page.locator(".mod-cal-h a.mod-ic").filter({ visible: true }).last().click();
  await page.waitForURL(/[?&]mois=/);
  await jours.last().click();
  await page.waitForURL(/[?&]date=/);
  const heures = page.locator("a.mod-time").filter({ visible: true });
  await (heure === "derniere" ? heures.last() : heures.first()).click();
}

/**
 * Choisit la dégustation de la démonstration dans « Nouvelle réservation ». Sans cela, l'écran propose la première visite
 * qui a de la place, toutes offres confondues : du samedi 17 h au lundi soir la démonstration n'a plus rien, et c'est
 * l'offre d'un autre parcours qui s'ouvre (échec constaté le samedi 2.1.2027 au soir, sur toutes les PR).
 */
export async function choisirDegustationDemo(form: Locator) {
  await form.getByRole("group", { name: "Événement" }).getByText("Dégustation des cépages autochtones").click();
}
