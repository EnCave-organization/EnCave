import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Pool } from "pg";
import { expect, test, type Locator, type Page } from "@playwright/test";

// E2.4 — Prévenir les visiteurs d'une fermeture. La démonstration n'envoie aucun e-mail : ce parcours lance un second
// serveur sur la même base, en mode test, où chaque e-mail devient un fichier (`scripts/terrain/courriels.mjs`). Rien ne sort de la machine.
const PORT = 3190;
const CAVE = `http://localhost:${PORT}/cave/trois-murets`;
const FERMETURES = `${CAVE}/agenda/fermetures`;
const MARQUE = Date.now();
const LONG = `Association des anciens apprentis cavistes et des amis du Cornalin de Fully, Saxon et environs ${MARQUE}`;
type Etat = "envoye" | "echec" | "demandee" | null;
type Visiteur = [nom: string, langue: "fr" | "de" | "en", email: boolean, etat: Etat];

let base: Pool;
let serveur: ChildProcess;
let courriels: string;
const fermetures: string[] = [];

/** Une fermeture dans `jours` jours, et une réservation par visiteur, une heure après l'autre. */
async function semer(motif: string, jours: number, visiteurs: Visiteur[]) {
  const { rows } = await base.query(
    "insert into fermetures (cave_id, du, au, motif) select id, current_date + $1::int, current_date + $1::int + 2, $2 from caves where slug = 'trois-murets' returning id",
    [jours, motif],
  );
  const id: string = rows[0].id;
  fermetures.push(id);
  for (const [n, [nom, langue, email, etat]] of visiteurs.entries()) {
    await base.query(
      `with f as (select id, cave_id, du from fermetures where id = $1),
        v as (insert into visiteurs (cave_id, nom, email, telephone, langue) select cave_id, $2, $3, '+41790000012', $4::langue from f returning id),
        r as (insert into reservations (cave_id, offre_id, visiteur_id, date, heure, adultes, langue, canal, statut, annulation_gratuite_heures)
          select f.cave_id, (select id from offres where cave_id = f.cave_id and statut = 'publiee' order by creee_le limit 1), v.id, f.du + 1, $5, 4, $4::langue, 'telephone', $6::statut_reservation, 24 from f, v returning id, date),
        m as (insert into messages_visiteur (cave_id, reservation_id, type, langue, etat, tentatives, envoye_le, details)
          select f.cave_id, r.id, 'fermeture', $4::langue, $7::etat_envoi, 3, case when $7 = 'envoye' then now() end, jsonb_build_object('date', r.date, 'heure', $5::text, 'mot', 'Le mot semé')
          from f, r where $7::text is not null returning id)
      insert into fermetures_prevenus (cave_id, fermeture_id, reservation_id, date, moyen, message_id) select f.cave_id, f.id, r.id, r.date, 'email', m.id from f, r, m`,
      [id, nom, email ? `v${n}.${MARQUE}@example.com` : null, langue, `${String(8 + Math.floor(n / 2)).padStart(2, "0")}:${n % 2 ? "30" : "00"}`, etat === "demandee" ? "demandee" : "confirmee", etat === "demandee" ? null : etat],
    );
  }
  return id;
}

test.beforeAll(async () => {
  base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
  courriels = mkdtempSync(join(tmpdir(), "encave-courriels-"));
  serveur = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], {
    env: {
      ...process.env, EMAILS_MODE: "test", EMAILS_ADRESSES_TEST: "essai@example.com", EMAILS_EXPEDITEUR: "reservations@example.com", BREVO_API_KEY: "factice",
      NODE_OPTIONS: "--import=./scripts/terrain/courriels.mjs", TERRAIN_COURRIELS: courriels,
    },
    stdio: "ignore",
  });
  await expect.poll(() => fetch(`http://localhost:${PORT}/connexion`).then((r) => r.status, () => 0), { timeout: 30_000 }).toBe(200);
});

test.afterAll(async () => {
  serveur?.kill();
  await base.query("delete from reservations where visiteur_id in (select id from visiteurs where nom like $1)", [`%${MARQUE}`]);
  await base.query("delete from visiteurs where nom like $1", [`%${MARQUE}`]);
  await base.query("delete from fermetures where id = any($1::uuid[])", [fermetures]);
  await base.end();
  rmSync(courriels, { recursive: true, force: true });
});

const carte = (page: Page, motif: string) => page.locator(".agenda-ligne", { hasText: motif });
async function telephonePropre(page: Page, cibles: Locator) {
  expect(await page.evaluate(() => Math.max(...[document.documentElement, ...document.querySelectorAll(".main")].map((z) => z.scrollWidth - z.clientWidth)))).toBeLessThanOrEqual(0);
  for (const cible of await cibles.filter({ visible: true }).all()) expect((await cible.boundingBox())!.height, (await cible.textContent())!).toBeGreaterThanOrEqual(44);
}

test("chaque visiteur porte son état, et un appel noté s'annule", async ({ page }) => {
  const motif = `Congés ${MARQUE}`;
  await semer(motif, 300, [[`Morand ${MARQUE}`, "fr", true, "envoye"], [`Keller ${MARQUE}`, "fr", false, null], [`Rey ${MARQUE}`, "fr", true, "demandee"], [`Anna ${MARQUE}`, "de", true, "echec"]]);
  await page.goto(FERMETURES);
  const ferm = carte(page, motif);
  await expect(ferm.getByText("4 réservations ces jours-là : 1 message pas parti, 1 à appeler, 1 à traiter")).toBeVisible();
  await expect(ferm.locator("li b")).toHaveText([/^Anna/, /^Keller/, /^Rey/, /^Morand/]);
  await expect(ferm.locator("li .ec-pill")).toHaveText(["Pas parti", "À appeler", "Demande", /^Prévenu le/]);
  await expect(ferm.getByRole("link", { name: /^Prévenir/ })).toHaveCount(0);
  await telephonePropre(page, ferm.locator(".ec-btn, .ferm-tel, .resa"));

  await ferm.getByRole("button", { name: /J'ai appelé/ }).click();
  await expect(page.getByText(`Appel noté pour Keller ${MARQUE}.`)).toBeVisible();
  await expect(ferm.getByText(/1 message pas parti, 1 à traiter/)).toBeVisible();
  await page.getByRole("status").getByRole("button", { name: "Annuler" }).click();
  await expect(ferm.getByRole("button", { name: /J'ai appelé/ })).toBeVisible();

  // Le même mot repart, et l'écran dit seul quand c'est fait.
  await ferm.getByRole("button", { name: /Réessayer/ }).click();
  await expect(page.getByText("Le message repart.")).toBeVisible();
  await expect(ferm.locator("li", { hasText: "Anna" }).getByText(/^Prévenu le/)).toBeVisible({ timeout: 15_000 });
  expect(readdirSync(courriels).map((f) => readFileSync(join(courriels, f), "utf8")).filter((c) => c.includes(`Anna ${MARQUE}`) && c.includes("Le mot semé"))).toHaveLength(1);
});

test("dix-huit visites : tout se lit avant l'envoi, puis chaque coché reçoit un seul message", async ({ page }) => {
  const motif = `Vendanges ${MARQUE}`;
  const visiteurs = Array.from({ length: 18 }, (_, n): Visiteur => [n === 0 ? LONG : `Visiteur ${n} ${MARQUE}`, n % 3 === 1 ? "de" : n % 3 === 2 ? "en" : "fr", n % 6 !== 5, null]);
  await semer(motif, 320, visiteurs);
  await page.goto(FERMETURES);
  await expect(carte(page, motif).getByText("Voir les 18 réservations")).toBeVisible();
  await expect(carte(page, motif).getByRole("listitem").first()).toBeHidden();
  await carte(page, motif).getByRole("link", { name: "Prévenir les visiteurs" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Prévenir les visiteurs" })).toBeVisible();
  await expect(page.locator(".pv-ligne")).toHaveCount(18);
  await expect(page.getByRole("button", { name: "Envoyer à 15 visiteurs" })).toBeInViewport();
  await telephonePropre(page, page.locator(".pv-ligne, .pv .ec-btn, .pv .lnk, .pv .ferm-tel, .pv .ec-seg button"));
  await page.getByLabel("Un mot pour le visiteur (facultatif)").fill("On vous attend en novembre.");
  await page.getByRole("button", { name: "Allemand" }).click();
  await expect(page.getByText(`Pour Visiteur 1 ${MARQUE}, en allemand. 5 autres le reçoivent en allemand, avec leur réservation.`)).toBeVisible();
  const apercu = page.frameLocator("iframe.apercu-cadre");
  await expect(apercu.getByText("On vous attend en novembre.")).toBeVisible();
  await expect(apercu.getByText("Unser Weinkeller ist an diesem Tag geschlossen", { exact: false })).toBeVisible();

  await page.getByRole("button", { name: "Tout décocher" }).click();
  await expect(page.getByRole("button", { name: "Coche au moins un visiteur" })).toBeDisabled();
  await page.getByRole("checkbox", { name: new RegExp(`Visiteur 1 ${MARQUE}`) }).check();
  await page.getByRole("checkbox", { name: /Association/ }).check();
  await page.getByRole("button", { name: "Envoyer à 2 visiteurs" }).dblclick();
  await expect(page.getByText("Un message part à 2 visiteurs. 3 autres restent à appeler.")).toBeVisible();
  // La liste reste ouverte là où la cave vient d'agir.
  await expect(carte(page, motif).locator("li .ec-pill", { hasText: /^Prévenu le/ })).toHaveCount(2, { timeout: 15_000 });
  const recus = readdirSync(courriels).map((f) => readFileSync(join(courriels, f), "utf8"));
  for (const nom of [LONG, `Visiteur 1 ${MARQUE}`]) expect(recus.filter((c) => c.includes(nom) && c.includes("On vous attend en novembre."))).toHaveLength(1);
});
