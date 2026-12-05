import { expect, type Page } from "@playwright/test";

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
      await page.getByLabel("Date à ajouter").fill(d.date);
      await page.getByLabel("Heure de cette date").fill(d.heure);
      await page.getByLabel("Heure de cette date").blur();
      await expect(page.getByLabel("Date à ajouter")).toHaveValue("");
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
