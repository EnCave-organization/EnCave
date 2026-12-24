import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Pool } from "pg";
import { expect, test, type Page } from "@playwright/test";
import { seConnecter } from "./aide-connexion";
import { estFerme } from "./aide-offre";

// Parcours E2.6 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
// Le serveur de l'essai tourne avec E2E_AGENDAS_LOCAL=1 : il peut lire un petit agenda servi par ce fichier, sur la machine.
// La base est la même que celle du serveur (DATABASE_URL) : on y vieillit les lectures, ce que 6 minutes d'attente feraient.
const CAVE = "/cave/trois-murets";
const NOM_AGENDA = `Agenda de Claire ${Date.now()}`;
const TITRE_RDV = "Rendez-vous chez le notaire";
const TITRE_RDV_2 = "Livraison de bouteilles chez le traiteur";
const JOUR_MS = 86_400_000;

test.describe.configure({ mode: "serial" });

/** Le prochain mercredi, au moins 2 jours plus loin, hors du blocage et de la fermeture de la démo : la dégustation de 10:00 y existe. */
function prochainMercredi(): string {
  const d = new Date(Date.now() + 2 * JOUR_MS);
  while (d.getUTCDay() !== 3 || d.toISOString().slice(0, 10) === "2026-12-16" || estFerme(d.toISOString().slice(0, 10))) d.setTime(d.getTime() + JOUR_MS);
  return d.toISOString().slice(0, 10);
}
const JOUR = prochainMercredi();
const compact = JOUR.replaceAll("-", "");

function rdv(uid: string, titre: string, debut: string, fin: string) {
  return ["BEGIN:VEVENT", `UID:${uid}@test`, "DTSTAMP:20261201T000000Z", `DTSTART;TZID=Europe/Zurich:${compact}T${debut.replace(":", "")}00`, `DTEND;TZID=Europe/Zurich:${compact}T${fin.replace(":", "")}00`, `SUMMARY:${titre}`, "END:VEVENT"].join("\r\n");
}
const agenda = (...evenements: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Essai//FR", ...evenements, "END:VCALENDAR", ""].join("\r\n");

/** Le petit serveur qui fait l'agenda de la cave : son contenu, son retard et sa panne se règlent depuis le test. */
const source = { contenu: agenda(rdv("a", TITRE_RDV, "10:00", "11:00")), delaiMs: 0, panne: false };
let serveur: Server;
let adresseAgenda = "";
let base: Pool;

test.beforeAll(async () => {
  serveur = createServer((req, rep) => {
    const repondre = () => {
      if (source.panne) {
        rep.writeHead(500).end("panne");
        return;
      }
      rep.writeHead(200, { "Content-Type": "text/calendar; charset=utf-8" }).end(source.contenu);
    };
    if (source.delaiMs) setTimeout(repondre, source.delaiMs);
    else repondre();
  });
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  adresseAgenda = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}/agenda-secret-${Date.now()}.ics`;
  base = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://postgres@localhost:5432/encave_e2e" });
});

test.afterAll(async () => {
  await new Promise((ok) => serveur.close(ok));
  await base.end();
});

/** Vieillit la lecture de l'agenda de l'essai : la prochaine visite de l'Agenda ou du module le relit. */
async function vieillir(minutes: number, lectureOk = false) {
  await base.query(
    `update agendas_externes set derniere_tentative = now() - make_interval(mins => $1)${lectureOk ? ", derniere_lecture_ok = now() - make_interval(mins => $1)" : ""} where nom = $2`,
    [minutes, NOM_AGENDA],
  );
}

async function sansDefilementHorizontal(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

const AGENDA_JOUR = `${CAVE}/agenda?v=jour&d=${JOUR}`;
const carte10h = (page: Page) => page.getByRole("region", { name: /^10:00, Dégustation/ });

/** Les horaires que le visiteur voit ce jour-là dans le module. */
async function heuresDuVisiteur(page: Page): Promise<string[]> {
  await page.goto("/r/trois-murets?lang=fr");
  await page.locator(".mod-offer").filter({ hasText: /Dégustation des cépages/ }).click();
  await expect(page.locator(".mod-cal")).toBeVisible();
  const u = new URL(page.url());
  u.searchParams.set("date", JOUR);
  u.searchParams.set("mois", JOUR.slice(0, 7));
  await page.goto(u.toString());
  await expect(page.locator(".mod-times")).toBeVisible();
  return (await page.locator(".mod-times .mod-time .num").allInnerTexts()).map((t) => t.trim());
}

test("l'onglet « Agenda relié » : propriétaire et bureau le voient, l'accueil est renvoyé", async ({ page, browser }) => {
  await page.goto(`${CAVE}/reglages/agenda`);
  await expect(page.getByRole("heading", { level: 1, name: "Agenda relié" })).toBeVisible();
  const mobile = page.viewportSize()!.width < 900;
  if (mobile) await page.getByRole("button", { name: "Réglages : Agenda relié", exact: true }).click();
  await expect(page.getByRole("link", { name: "Agenda relié", exact: true })).toHaveAttribute("aria-current", "page");
  if (mobile) await page.keyboard.press("Escape");
  await sansDefilementHorizontal(page);

  for (const [email, voit] of [["pierre@trois-murets.example", true], ["lea@trois-murets.example", false]] as const) {
    const contexte = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: { cookies: [], origins: [] } });
    const autre = await contexte.newPage();
    await seConnecter(autre, email);
    await autre.goto(`${CAVE}/reglages/agenda`);
    if (voit) {
      await expect(autre.getByRole("heading", { level: 1, name: "Agenda relié" })).toBeVisible();
      await autre.getByRole("button", { name: "Réglages : Agenda relié" }).click();
      await expect(autre.getByRole("link", { name: "Messages", exact: true })).toBeVisible();
    } else {
      await expect(autre).toHaveURL(/\/cave\/trois-murets\/aujourdhui/);
      await expect(autre).toHaveURL(/refus=role/);
    }
    await contexte.close();
  }
});

test("avant de relier : le visiteur voit la dégustation de 10:00, l'Agenda ne montre rien d'externe", async ({ page }) => {
  // Un reste d'un essai interrompu : on retire les agendas reliés avant de commencer.
  await base.query("delete from agendas_externes");
  expect(await heuresDuVisiteur(page)).toContain("10:00");
  await page.goto(AGENDA_JOUR);
  await expect(carte10h(page).getByRole("button", { name: /^Bloquer 10:00/ })).toBeVisible();
  await expect(page.getByText(/Agendas reliés lus/)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Dans tes autres agendas" })).toHaveCount(0);
});

test("relier un agenda : adresse refusée, lecture d'essai annoncée, adresse jamais ré-affichée, doublon refusé", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/agenda`);
  const formulaire = page.getByRole("form", { name: "Relier un agenda" });
  await formulaire.getByLabel("Nom de l'agenda").fill(NOM_AGENDA);
  await formulaire.getByLabel("Adresse secrète au format iCal").fill("ftp://exemple.test/agenda.ics");
  await formulaire.getByRole("button", { name: "Relier cet agenda" }).click();
  await expect(page.getByText("Cette adresse ne marche pas : colle l'adresse secrète au format iCal (https).")).toBeVisible();

  // Lecture d'essai lente : le bouton le dit pendant l'appel.
  source.delaiMs = 2_500;
  await page.getByRole("form", { name: "Relier un agenda" }).getByLabel("Nom de l'agenda").fill(NOM_AGENDA);
  await page.getByRole("form", { name: "Relier un agenda" }).getByLabel("Adresse secrète au format iCal").fill(adresseAgenda);
  await page.getByRole("button", { name: "Relier cet agenda" }).click();
  await expect(page.getByText("Lecture de l'agenda…").first()).toBeVisible({ timeout: 2_000 });
  await expect(page.getByText("Agenda relié. Ses rendez-vous bloquent maintenant les créneaux.")).toBeVisible();
  source.delaiMs = 0;

  const ligne = page.getByRole("listitem").filter({ hasText: NOM_AGENDA });
  await expect(ligne.getByText(/Autre agenda/)).toBeVisible();
  await expect(ligne.getByText("1 rendez-vous")).toBeVisible();
  await expect(ligne.getByText(/lu à l'instant|lu il y a/)).toBeVisible();
  // L'adresse secrète n'apparaît nulle part dans la page.
  expect(await page.content()).not.toContain(adresseAgenda);
  expect(await page.content()).not.toContain(new URL(adresseAgenda).pathname);
  await sansDefilementHorizontal(page);

  // Deux fois la même adresse : refusé.
  await page.getByRole("form", { name: "Relier un agenda" }).getByLabel("Nom de l'agenda").fill("Encore");
  await page.getByRole("form", { name: "Relier un agenda" }).getByLabel("Adresse secrète au format iCal").fill(adresseAgenda);
  await page.getByRole("button", { name: "Relier cet agenda" }).click();
  await expect(page.getByText("Cet agenda est déjà relié.")).toBeVisible();
});

test("Agenda, vue jour : tuile occupée, bloc « Dans tes autres agendas », bandeau à la place de Bloquer", async ({ page }) => {
  await page.goto(AGENDA_JOUR);
  const carte = carte10h(page);
  await expect(carte.getByText("Occupé dans ton agenda").first()).toBeVisible();
  await expect(carte.getByText("Pour libérer le créneau, déplace le rendez-vous dans ton agenda.")).toBeVisible();
  await expect(carte.getByText(TITRE_RDV)).toBeVisible();
  await expect(carte.getByRole("button", { name: /Bloquer|Débloquer/ })).toHaveCount(0);
  // La cave peut quand même réserver à la main.
  await expect(carte.getByRole("link", { name: "Réserver" })).toBeVisible();
  const bloc = page.getByRole("region", { name: "Dans tes autres agendas" });
  await expect(bloc.getByText(TITRE_RDV)).toBeVisible();
  await expect(bloc.getByText("10:00")).toBeVisible();
  await expect(bloc.getByText(new RegExp(`Autre agenda · ${NOM_AGENDA}`))).toBeVisible();
  // Le 15:00, lui, reste libre : on peut le bloquer.
  await expect(page.getByRole("region", { name: /^15:00, Dégustation/ }).getByRole("button", { name: /^Bloquer 15:00/ })).toBeVisible();
  await expect(page.getByText(/Agendas reliés lus (à l'instant|il y a)/)).toBeVisible();
  await expect(page.getByText(/depuis plus d'une heure/)).toHaveCount(0);
  await sansDefilementHorizontal(page);
});

test("Agenda, vues semaine et mois : le rendez-vous, la tuile occupée et la légende", async ({ page }) => {
  await page.goto(`${CAVE}/agenda?v=semaine&d=${JOUR}`);
  const jour = page.locator(`section.ag-day[data-jour="${JOUR}"]`);
  await expect(jour.getByText(TITRE_RDV)).toBeVisible();
  await expect(jour.locator(".ec-slot--external").filter({ hasText: /Occupé dans ton agenda/ })).toBeVisible();
  await expect(page.getByLabel("Légende").getByText("Occupé dans ton agenda")).toBeVisible();
  await sansDefilementHorizontal(page);

  await page.goto(`${CAVE}/agenda?v=mois&d=${JOUR}`);
  await expect(page.locator(`a.ag-cell[data-date="${JOUR}"]`)).toHaveAttribute("aria-label", /1 rendez-vous dans tes autres agendas/);
  await page.locator(`a.ag-cell[data-date="${JOUR}"]`).click();
  const panneau = page.getByRole("region", { name: /^Détail du/ });
  await expect(panneau.getByRole("region", { name: "Dans tes autres agendas" }).getByText(TITRE_RDV)).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("le visiteur ne voit plus le créneau de 10:00 occupé dans l'agenda de la cave", async ({ page }) => {
  const heures = await heuresDuVisiteur(page);
  expect(heures).not.toContain("10:00");
  expect(heures).toContain("15:00");
});

test("un nouveau rendez-vous est vu après 6 minutes, sans rien faire de plus que d'ouvrir l'Agenda", async ({ page }) => {
  source.contenu = agenda(rdv("a", TITRE_RDV, "10:00", "11:00"), rdv("b", TITRE_RDV_2, "15:00", "16:00"));
  await vieillir(6);
  await page.goto(AGENDA_JOUR);
  // La relecture part après la réponse : l'affichage qui la déclenche ne la montre pas encore.
  await expect(async () => {
    await page.reload();
    await expect(page.getByRole("region", { name: "Dans tes autres agendas" }).getByText(TITRE_RDV_2)).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByRole("region", { name: /^15:00, Dégustation/ }).getByText("Occupé dans ton agenda").first()).toBeVisible();
});

test("source lente : l'Agenda s'affiche tout de suite, la lenteur est dite dans Réglages", async ({ page }) => {
  source.delaiMs = 12_000;
  await vieillir(6);
  const debut = Date.now();
  await page.goto(AGENDA_JOUR);
  await expect(page.getByRole("heading", { level: 1, name: "Agenda" })).toBeVisible();
  expect(Date.now() - debut).toBeLessThan(3_000);
  // Les rendez-vous connus restent affichés pendant ce temps.
  await expect(page.getByRole("region", { name: "Dans tes autres agendas" }).getByText(TITRE_RDV)).toBeVisible();
  // La lecture abandonne au bout de quelques secondes : Réglages le dit.
  await expect(async () => {
    await page.goto(`${CAVE}/reglages/agenda`);
    await expect(page.getByText("L'agenda a mis trop de temps à répondre.")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  source.delaiMs = 0;
});

test("source en panne : on garde les derniers rendez-vous, et on avertit après plus d'une heure", async ({ page }) => {
  source.panne = true;
  await vieillir(6, true);
  await page.goto(AGENDA_JOUR);
  await expect(async () => {
    await page.goto(`${CAVE}/reglages/agenda`);
    await expect(page.getByText("L'agenda est momentanément injoignable.")).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  // Les réservations ne sont pas bloquées pour autant : le visiteur voit toujours des heures.
  await page.goto(AGENDA_JOUR);
  await expect(page.getByRole("region", { name: "Dans tes autres agendas" }).getByText(TITRE_RDV)).toBeVisible();
  await expect(page.getByText(/depuis plus d'une heure/)).toHaveCount(0);

  // Plus d'une heure sans lecture réussie : le bandeau, avec le lien vers Réglages.
  await vieillir(90, true);
  await page.goto(AGENDA_JOUR);
  const bandeau = page.getByRole("alert").filter({ hasText: /depuis plus d'une heure/ });
  await expect(bandeau).toBeVisible();
  await expect(bandeau.getByText(NOM_AGENDA)).toBeVisible();
  await bandeau.getByRole("link", { name: "Voir dans Réglages" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Agenda relié" })).toBeVisible();
  await sansDefilementHorizontal(page);
  source.panne = false;
});

test("le flux des réservations : ajouter à Google, adresse pour Outlook, nouvelle adresse", async ({ page, request }) => {
  await page.goto(`${CAVE}/reglages/agenda`);
  const google = page.getByRole("link", { name: "Ajouter à Google Agenda" });
  const href = (await google.getAttribute("href"))!;
  expect(href.startsWith("https://calendar.google.com/calendar/r?cid=")).toBe(true);
  const webcal = decodeURIComponent(href.split("cid=")[1]);
  expect(webcal).toMatch(/^webcal:\/\/.+\/flux\/trois-murets\/[a-f0-9]{64}\/reservations\.ics$/);
  const flux = webcal.replace("webcal://", "http://");

  const copie = await request.get(flux);
  expect(copie.status()).toBe(200);
  expect(copie.headers()["content-type"]).toContain("text/calendar");
  expect(await copie.text()).toContain("BEGIN:VCALENDAR");

  // Outlook : le bouton copie ; si le navigateur refuse, l'adresse apparaît dans un champ en lecture seule.
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("refusé")) }, configurable: true }));
  await page.getByRole("button", { name: "Copier l'adresse pour Outlook" }).click();
  const champ = page.getByLabel("Adresse du flux, à coller dans Outlook");
  await expect(champ).toBeVisible();
  await expect(champ).toHaveAttribute("readonly", "");
  await expect(champ).toHaveValue(flux);
  await expect(page.getByText(/jusqu'à 24 h/)).toBeVisible();
  await sansDefilementHorizontal(page);

  // Nouvelle adresse : une confirmation, puis l'ancienne ne marche plus.
  await page.getByText("Générer une nouvelle adresse", { exact: true }).click();
  await page.getByRole("button", { name: "Oui, générer une nouvelle adresse" }).click();
  await expect(page.getByText("Nouvelle adresse créée. L'ancienne ne marche plus : ajoute la nouvelle à Google ou Outlook.")).toBeVisible();
  expect((await request.get(flux)).status()).toBe(404);
  const nouveau = decodeURIComponent((await page.getByRole("link", { name: "Ajouter à Google Agenda" }).getAttribute("href"))!.split("cid=")[1]).replace("webcal://", "http://");
  expect(nouveau).not.toBe(flux);
  expect((await request.get(nouveau)).status()).toBe(200);
});

test("retirer l'agenda : ses rendez-vous ne bloquent plus rien", async ({ page }) => {
  await page.goto(`${CAVE}/reglages/agenda`);
  const ligne = page.getByRole("listitem").filter({ hasText: NOM_AGENDA });
  await ligne.getByText("Retirer", { exact: true }).click();
  await ligne.getByRole("button", { name: "Oui, retirer" }).click();
  await expect(page.getByText("Agenda retiré. Ses rendez-vous ne bloquent plus rien.")).toBeVisible();
  await expect(page.getByText(NOM_AGENDA)).toHaveCount(0);

  await page.goto(AGENDA_JOUR);
  await expect(carte10h(page).getByRole("button", { name: /^Bloquer 10:00/ })).toBeVisible();
  await expect(page.getByText(/Agendas reliés lus/)).toHaveCount(0);
});
