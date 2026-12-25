import { Pool } from "pg";
import { expect, test } from "@playwright/test";

// Pilote, point 4 : un message non parti se voit dans « À faire ». En mode essai aucun envoi n'échoue :
// l'échec est posé dans la base du serveur (DATABASE_URL), sur un visiteur propre à ce parcours.
const CAVE = "/cave/trois-murets";
const NOM = `Jean Rey ${Date.now()}`;
let base: Pool;
let visiteur = "";

test.beforeAll(async () => {
  base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  const { rows } = await base.query(
    `with c as (select id from caves where slug = 'trois-murets'),
      v as (insert into visiteurs (cave_id, nom, email, langue) select id, $1, 'jean.rey@example.con', 'fr' from c returning id, cave_id),
      r as (insert into reservations (cave_id, offre_id, visiteur_id, date, heure, adultes, langue, canal, statut, annulation_gratuite_heures)
        select v.cave_id, (select id from offres where cave_id = v.cave_id and statut = 'publiee' order by creee_le limit 1), v.id, current_date + 400, '10:00', 2, 'fr', 'telephone', 'confirmee', 24 from v returning id, cave_id),
      m as (insert into messages_visiteur (cave_id, reservation_id, type, langue, etat, erreur, tentatives)
        select r.cave_id, r.id, t::type_message, 'fr', 'echec', 'Refus.', 3 from r, unnest(array['confirmation', 'rappel']) t)
    select id from v`,
    [NOM],
  );
  visiteur = rows[0].id;
});

test.afterAll(async () => {
  await base.query("delete from reservations where visiteur_id = $1", [visiteur]);
  await base.query("delete from visiteurs where id = $1", [visiteur]);
  await base.end();
});

test("un message non parti : « C'est réglé » en ferme un, corriger l'e-mail fait repartir l'autre", async ({ page }) => {
  const ligne = (libelle: string) => page.locator(".todo-row", { hasText: `${libelle} · ${NOM}` });
  await page.goto(`${CAVE}/aujourdhui`);
  await expect(ligne("Confirmation non partie")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  for (const cible of await ligne("Rappel non parti").locator(".ec-btn").all()) expect((await cible.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await ligne("Rappel non parti").getByRole("button", { name: "C'est réglé" }).click();
  await expect(page.getByText("C'est noté : ce message ne partira plus.")).toBeVisible();
  await expect(ligne("Rappel non parti")).toHaveCount(0);

  await ligne("Confirmation non partie").getByRole("link", { name: "Ouvrir" }).click();
  await expect(page.getByText("Prévenu par la cave.")).toBeVisible();
  await page.getByRole("link", { name: NOM }).click();
  await page.getByLabel("E-mail").fill("jean.rey@example.com");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText(/Ce qui n'était pas parti va repartir/)).toBeVisible();
  await page.goto(`${CAVE}/aujourdhui`);
  await expect(page.locator(".todo-row", { hasText: NOM })).toHaveCount(0);
});
