import { expect, type Page } from "@playwright/test";

/**
 * Choisit une date (« AAAA-MM-JJ ») dans le calendrier maison du back-office (composants/selecteur-date.tsx) :
 * ouvre le champ nommé `libelle`, feuillette les mois jusqu'au jour, le touche.
 */
export async function choisirDate(page: Page, libelle: string, date: string) {
  await page.getByRole("button", { name: new RegExp(`^${libelle} :`) }).click();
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
    // L'heure s'ajoute toute seule (3.2), sans aucun jour : on coche tous les jours, comme avant.
    await page.getByLabel("Heure à ajouter").fill(heure);
    await page.getByLabel("Heure à ajouter").blur();
    for (const jour of ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]) {
      await page.getByRole("button", { name: `${jour} ${heure}` }).click();
    }
    await expect(page.getByRole("button", { name: `Lundi ${heure}` })).toHaveAttribute("aria-pressed", "true");
  }
  if (o.dates?.length) {
    await page.getByText("Dates précises", { exact: true }).click();
    for (const d of o.dates) {
      await choisirDate(page, "Date à ajouter", d.date);
      await page.getByLabel("Heure de cette date").fill(d.heure);
      await page.getByLabel("Heure de cette date").blur();
      await expect(page.getByRole("button", { name: /^Date à ajouter : Choisir la date/ })).toBeVisible();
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
