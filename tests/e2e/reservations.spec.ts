import { expect, test, type Locator, type Page } from "@playwright/test";
import { choisirDate, creerOffreEnEtapes, estFerme, jourOuvert, taperHeure } from "./aide-offre";

// Parcours E3 sur la cave de démonstration (seed, ENCAVE_DEMO=oui), à 390 px.
const CAVE = "/cave/trois-murets";

test.describe.configure({ mode: "serial" });

async function sansDefilementHorizontal(page: Page) {
  const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largeur).toBeLessThanOrEqual(390);
}

/** Une offre publiée, de 11:00 et 16:00 tous les jours, 12 places. */
async function offreReservable(page: Page, titre: string): Promise<string> {
  return creerOffreEnEtapes(page, CAVE, { titre, heures: ["11:00", "16:00"] });
}

const demain = () => jourOuvert(2);

/** Touche la première date affichée à cette heure : le jour demandé dans l'adresse. */
const toucherHeure = async (form: Locator, heure: string) => {
  const jour = await form.locator("[name=date]").inputValue();
  await form.locator("label", { has: form.page().locator(`input[value="${jour}|${heure}:00"]`) }).click();
};

let offreId = "";
let ficheUrl = "";
const marque = Date.now();
const nom = `Anna e2e ${marque}`;
const email = `anna.${marque}@example.ch`;

test("saisie en moins de 30 secondes, puis la réservation est partout", async ({ page }) => {
  offreId = await offreReservable(page, `Réservable e2e ${Date.now()}`);
  const jour = demain();
  const debut = Date.now();
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${jour}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await toucherHeure(form, "11");
  await form.getByRole("button", { name: "Un de plus (adultes)" }).click();
  await form.getByLabel("Nom").fill(nom);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(email);
  await form.getByText("DE", { exact: true }).click();
  await sansDefilementHorizontal(page);
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  const duree = Date.now() - debut;
  console.log(`Saisie d'une réservation : ${duree} ms`);
  expect(duree).toBeLessThan(30_000);
  ficheUrl = page.url().split("?")[0];
  await expect(page.getByText("Confirmée").first()).toBeVisible();
  await expect(page.getByText("3 adultes")).toBeVisible();
  // Campagne 3 : dès l'affichage, l'état définitif (jamais « Prêt à partir » en mode essai).
  await expect(page.getByText("Mode essai : rien n'est parti · allemand")).toBeVisible();
  await sansDefilementHorizontal(page);

  // E3.9 : retrouvée par la recherche.
  await page.goto(`${CAVE}/reservations`);
  await page.getByLabel("Chercher dans les réservations").fill(`anna.${marque}@`);
  await page.getByLabel("Chercher dans les réservations").press("Enter");
  await expect(page.getByRole("link", { name: nom })).toBeVisible();
  await sansDefilementHorizontal(page);

  // E3.2 : les places sont prises dans l'agenda.
  await page.goto(`${CAVE}/agenda?v=jour&d=${jour}`);
  const carte = page.locator(`[data-c-offre="${offreId}"][data-c-heure="11:00"]`);
  await expect(carte.getByRole("link", { name: nom })).toBeVisible();
  await expect(carte.getByText("3 / 12")).toBeVisible();
});

test("retour 5.1 : sept jours d'un toucher, puis « Autre date » ouvre le calendrier maison (heure libre : un jour sans créneau se choisit aussi)", async ({ page }) => {
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await expect(form.locator(".nr-jour")).toHaveCount(7);
  await expect(form.locator('input[type="date"]')).toHaveCount(0);
  await form.getByRole("button", { name: "Autre date" }).click();
  const feuille = page.getByRole("dialog");
  await expect(feuille).toBeVisible();
  // Les jours passés ne se choisissent pas, les jours ouverts portent un point.
  const hier = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const jourDuMois = Number(hier.slice(8, 10));
  const caseHier = feuille.locator(`[data-date="${hier}"]`);
  await expect(feuille.locator("[data-date]").first()).toBeVisible();
  // Le calendrier s'ouvre après les dates déjà montrées, parfois le mois suivant : on recule d'un mois pour voir hier, puis on y revient.
  const recule = jourDuMois < 28 && !(await caseHier.count());
  if (recule) await page.getByRole("button", { name: "Mois précédent" }).click();
  if (jourDuMois < 28) await expect(caseHier).toHaveAttribute("aria-disabled", "true");
  if (recule) await page.getByRole("button", { name: "Mois suivant" }).click();
  await expect(feuille.locator("[data-point]").first()).toBeVisible();
  await sansDefilementHorizontal(page);
  // Un mois plus loin, plus aucun jour n'est grisé : la cave note aussi un jour sans créneau (E3).
  await page.getByRole("button", { name: "Mois suivant" }).click();
  await expect(feuille.locator("[data-date][aria-disabled=true]")).toHaveCount(0);
  await page.getByRole("button", { name: "Mois précédent" }).click();
  // Un jour plus loin : un seul toucher le choisit, la feuille se ferme, les créneaux réels s'affichent juste après.
  await page.getByRole("button", { name: "Mois suivant" }).click();
  await feuille.locator("[data-date]:not([aria-disabled=true])").last().click();
  await expect(feuille).toBeHidden();
  // Deux heures ce jour-là : elles restent à l'écran, le jour choisi en haut de la liste.
  await expect(form.locator(".nr-jour")).toHaveCount(8);
  await expect(form.locator(".nr-jour").first().locator("input:checked")).toHaveCount(1);
});

test("glisser la réservation vers un autre créneau : confirmation, puis déplacée", async ({ page }) => {
  const jour = demain();
  await page.goto(`${CAVE}/agenda?v=jour&d=${jour}`);
  const resa = page.locator(`[data-c-heure="11:00"][data-c-offre="${offreId}"] [data-reservation]`);
  const cible = page.locator(`[data-c-heure="16:00"][data-c-offre="${offreId}"]`);
  await resa.scrollIntoViewIfNeeded();
  const a = (await resa.boundingBox())!;
  await page.mouse.move(a.x + a.width - 20, a.y + a.height / 2);
  await page.mouse.down();
  // Le créneau de 16:00 est plus bas : on tient près du bord, la page défile seule jusqu'à lui.
  let b = (await cible.boundingBox())!;
  for (let i = 0; i < 100 && (b.y < 80 || b.y + 40 > 780); i++) {
    await page.mouse.move(a.x + 40, b.y < 80 ? 20 : 830, { steps: 2 });
    await page.waitForTimeout(60);
    b = (await cible.boundingBox())!;
  }
  // La page défile tant que la souris reste au bord : on revient au milieu, puis on mesure. Sinon le créneau
  // bouge entre la mesure et le lâcher, et la réservation tombe à côté quand la machine est lente (CI du 25.12.2026).
  await page.mouse.move(a.x + 40, 422);
  b = (await cible.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + 20, { steps: 10 });
  await page.mouse.up();
  const dialogue = page.getByRole("dialog", { name: "Déplacer la réservation" });
  await expect(dialogue).toBeVisible();
  await dialogue.getByRole("button", { name: "Déplacer", exact: true }).click();
  await expect(page.getByText("Réservation déplacée.")).toBeVisible();
  await expect(page.locator(`[data-c-heure="16:00"][data-c-offre="${offreId}"]`).getByRole("link", { name: nom })).toBeVisible();
  await page.goto(ficheUrl);
  await expect(page.getByText("Réservation modifiée").first()).toBeVisible();
});

test("sur ordinateur, glisser la réservation dans la semaine vers un autre jour, même heure", async ({ page }) => {
  // Retour de Sam (4.12.2026) : la vue semaine montre qui vient et chaque nom se glisse à la souris.
  // Haute fenêtre : la base des parcours accumule des offres, la tuile visée doit rester à l'écran.
  await page.setViewportSize({ width: 1280, height: 3000 });
  const de = demain();
  const vers = new Date(Date.parse(de) + 86_400_000).toISOString().slice(0, 10);
  // La semaine de `de` ; si `vers` tombe la semaine suivante, on glisse vers la veille.
  const lundi = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x.toISOString().slice(0, 10); };
  const cibleJour = lundi(vers) === lundi(de) ? vers : new Date(Date.parse(de) - 86_400_000).toISOString().slice(0, 10);
  await page.goto(`${CAVE}/agenda?v=semaine&d=${de}`, { waitUntil: "networkidle" });
  const resa = page.locator(`[data-c-date="${de}"][data-c-offre="${offreId}"] [data-reservation]`).first();
  const cible = page.locator(`[data-c-date="${cibleJour}"][data-c-offre="${offreId}"][data-c-heure="16:00"]`);
  await expect(resa).toBeVisible();
  await expect(cible).toBeVisible();
  const a = (await resa.boundingBox())!;
  const b = (await cible.boundingBox())!;
  await page.mouse.move(a.x + 10, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + 20, b.y + 10, { steps: 12 });
  await page.mouse.up();
  const dialogue = page.getByRole("dialog", { name: "Déplacer la réservation" });
  await expect(dialogue).toBeVisible();
  await dialogue.getByRole("button", { name: "Annuler" }).click();
  await expect(dialogue).toBeHidden();
  // Un simple clic au bord droit de la ligne, loin du nom, ouvre la fiche.
  await page.mouse.click(a.x + a.width - 4, a.y + a.height / 2);
  await expect(page).toHaveURL(/\/reservations\/[0-9a-f-]{36}/);
});

test("dépasser la capacité demande de forcer", async ({ page }) => {
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${demain()}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await toucherHeure(form, "16");
  // 3 déjà pris sur 12 : 10 adultes dépassent.
  for (let i = 0; i < 8; i++) await form.getByRole("button", { name: "Un de plus (adultes)" }).click();
  await form.getByLabel("Nom").fill(`Groupe e2e ${Date.now()}`);
  await expect(form.getByText("Il reste 9 places à cette heure, pas 10.")).toBeVisible();
  await expect(form.getByRole("button", { name: "Enregistrer", exact: true })).toBeDisabled();
  await form.getByLabel("Inscrire quand même").check();
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("Réservation créée (inscrite quand même)")).toBeVisible();
});

// Loin de « demain » : à 3 jours, une fermeture de la démo repoussait les deux dates sur le même jour, et les places ne tombaient plus juste.
const dansTroisJours = () => jourOuvert(60);

test("l'heure ne saute pas quand le groupe dépasse les places, et le nombre se tape", async ({ page }) => {
  // 11:00 n'a plus qu'une place : la saisie propose 16:00.
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${dansTroisJours()}`);
  let form = page.getByRole("form", { name: "Nouvelle réservation" });
  await toucherHeure(form, "11");
  await form.getByLabel("Combien (adultes)").fill("11");
  await form.getByLabel("Nom").fill(`Car e2e ${Date.now()}`);
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("11 adultes")).toBeVisible();

  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${dansTroisJours()}`);
  form = page.getByRole("form", { name: "Nouvelle réservation" });
  await expect(form.locator("[name=heure]")).toHaveValue("16:00");
  // Un car de 14 : tapé d'un coup ; l'heure reste 16:00 (avant : elle sautait sur 11:00).
  await form.getByLabel("Combien (adultes)").fill("14");
  await expect(form.locator("[name=heure]")).toHaveValue("16:00");
  await expect(form.getByText("Il reste 12 places à cette heure, pas 14.")).toBeVisible();
  await form.getByRole("button", { name: "Un de moins (adultes)" }).click();
  await expect(form.getByLabel("Combien (adultes)")).toHaveValue("13");
  await expect(form.locator("[name=heure]")).toHaveValue("16:00");
  await sansDefilementHorizontal(page);
});

test("un visiteur connu retrouve sa langue à la saisie", async ({ page }) => {
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${dansTroisJours()}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await expect(form.getByRole("radio", { name: "Français" })).toBeChecked();
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(email);
  await expect(form.getByText(`Déjà venu : ${nom}.`)).toBeVisible();
  await expect(form.getByText("Langue de ce visiteur : allemand.")).toBeVisible();
  await expect(form.getByRole("radio", { name: "Allemand" })).toBeChecked();
  // L'offre n'a pas d'allemand relu : la cave le voit avant d'enregistrer (campagne 2).
  await expect(form.getByText(/Cette offre n'est pas relue en allemand/)).toBeVisible();
});

test("annuler une erreur de saisie : le toast dit qu'aucun message ne part, et ne revient pas au rechargement", async ({ page }) => {
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${demain()}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await toucherHeure(form, "11");
  await form.getByLabel("Nom").fill(`Doublon e2e ${marque}`);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(`doublon.${marque}@example.ch`);
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Doublon e2e ${marque}` })).toBeVisible();
  await page.getByRole("link", { name: "Annuler" }).click();
  // Campagne 3 : avant le choix, l'écran dit quoi faire.
  await expect(page.getByText(/Choisis un motif\. « Doublon ou erreur de saisie » annule sans prévenir/)).toBeVisible();
  await page.getByText("Doublon ou erreur de saisie", { exact: true }).click();
  await page.getByRole("button", { name: "Annuler sans prévenir" }).click();
  await expect(page.getByText("Réservation annulée. Aucun message n'est envoyé au visiteur.")).toBeVisible();
  // Refonte : annuler ramène à la liste, comme refuser ; « Voir » rouvre la fiche.
  await expect(page).toHaveURL(/\/reservations(\?|$)/);
  await expect(page).not.toHaveURL(/fait=/);
  await page.reload();
  await expect(page.getByRole("status").filter({ hasText: "Réservation annulée" })).toHaveCount(0);
  await page.goto(`${CAVE}/reservations?f=annulees&q=${encodeURIComponent(`Doublon e2e ${marque}`)}`);
  await page.getByRole("link", { name: `Doublon e2e ${marque}` }).click();
  await expect(page.getByText("Annulée par la cave").first()).toBeVisible();
});

test("la recherche ignore les accents : « muller » trouve Müller", async ({ page }) => {
  await page.goto(`${CAVE}/reservations?f=toutes`);
  await page.getByLabel("Chercher dans les réservations").fill("muller");
  await page.getByLabel("Chercher dans les réservations").press("Enter");
  await expect(page.getByRole("link", { name: "Anna Müller" }).first()).toBeVisible();
});

test("fermer un jour qui a des réservations : elles restent visibles, avec une alerte", async ({ page }) => {
  const jour = dansTroisJours();
  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Motif").fill("Vendanges e2e réservées");
  await choisirDate(page, "Du", jour);
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await expect(page.getByText(/1 réservation tombe dans ces jours\. Elle n'est pas annulée/)).toBeVisible();
  // Une cave d'essai n'envoie aucun e-mail : ce visiteur est à appeler.
  await expect(page.getByText("1 réservation ces jours-là : 1 à appeler")).toBeVisible();
  await sansDefilementHorizontal(page);
  await page.getByRole("link", { name: /Car e2e.*11:00 · 11 pers\./ }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Car e2e/ })).toBeVisible();

  await page.goto(`${CAVE}/agenda?v=jour&d=${jour}`);
  await expect(page.getByText("Fermé : Vendanges e2e réservées, mais 11 personnes sont réservées")).toBeVisible();
  await expect(page.locator(`[data-c-offre="${offreId}"][data-c-heure="11:00"]`).getByRole("link", { name: /Car e2e/ })).toBeVisible();
  await sansDefilementHorizontal(page);

  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Retirer la fermeture Vendanges e2e réservées", { exact: true }).click();
  await page.getByRole("button", { name: "Oui, retirer" }).filter({ visible: true }).click();
  await expect(page.getByText("Fermeture retirée.")).toBeVisible();
});

test("annuler depuis la liste d'une fermeture ramène aux fermetures et dit ce qui est fait", async ({ page }) => {
  const jour = dansTroisJours();
  const client = `Fermé e2e ${marque}`;
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${jour}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await toucherHeure(form, "16");
  await form.getByLabel("Nom").fill(client);
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: client })).toBeVisible();

  await page.goto(`${CAVE}/agenda/fermetures`);
  await page.getByLabel("Motif").fill("Annuler e2e");
  await choisirDate(page, "Du", jour);
  await page.getByRole("button", { name: "Ajouter la fermeture" }).click();
  await page.getByRole("link", { name: new RegExp(client) }).click();
  await expect(page.getByRole("link", { name: "Fermetures" }).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "Annuler" }).click();
  await page.getByText("Doublon ou erreur de saisie", { exact: true }).click();
  await page.getByRole("button", { name: "Annuler sans prévenir" }).click();
  await expect(page.getByText("Réservation annulée. Aucun message n'est envoyé au visiteur.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Fermetures" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(client) })).toHaveCount(0);

  await page.getByLabel("Retirer la fermeture Annuler e2e", { exact: true }).click();
  await page.getByRole("button", { name: "Oui, retirer" }).filter({ visible: true }).click();
  await expect(page.getByText("Fermeture retirée.")).toBeVisible();
});

test("annuler avec un motif prépare le message en mode essai", async ({ page }) => {
  await page.goto(ficheUrl);
  await page.getByRole("link", { name: "Annuler" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Annuler la réservation" })).toBeVisible();
  await page.getByText("Météo").click();
  await page.getByRole("button", { name: "Annuler la réservation" }).click();
  // Refonte : retour à la liste, « Voir » rouvre la fiche annulée.
  await expect(page.getByRole("heading", { level: 1, name: "Réservations" })).toBeVisible();
  await page.getByRole("status").getByRole("link", { name: "Voir" }).click();
  await expect(page.getByText("Annulée par la cave").first()).toBeVisible();
  await expect(page.getByText("Annulée. Motif : météo")).toBeVisible();
  await expect(page.getByText("Annulation", { exact: true })).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("fiche du visiteur et demande à chiffrer de la démo", async ({ page }) => {
  await page.goto(`${CAVE}/visiteurs`);
  await page.getByLabel("Chercher un visiteur").fill(email);
  await page.getByLabel("Chercher un visiteur").press("Enter");
  await page.getByRole("link", { name: nom }).click();
  await expect(page.getByRole("heading", { level: 1, name: nom })).toBeVisible();
  await expect(page.getByText("parle allemand")).toBeVisible();
  await sansDefilementHorizontal(page);

  await page.goto(`${CAVE}/reservations?f=traiter`);
  await page.getByRole("link", { name: "Fiduciaire Morand" }).first().click();
  await expect(page.getByText("Chiffrer la demande")).toBeVisible();
  await sansDefilementHorizontal(page);
});

test("changer d’offre, modifier deux fois sans recharger et annuler sans e-mail", async ({ page }) => {
  const autre = await offreReservable(page, "Bureau " + marque);
  const date = jourOuvert(12);
  await page.goto(CAVE + "/reservations/nouvelle?o=" + offreId + "&d=" + date + "&h=16:00");
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await expect(form).toBeVisible();
  // Tout est donné : l'écran s'ouvre replié sur la phrase, « Changer » rouvre les événements.
  await form.getByRole("button", { name: "Changer" }).click();
  const autres = form.getByRole("button", { name: /^Voir/ });
  if (await autres.count()) await autres.click();
  await form.locator(".nr-ev").getByText("Bureau " + marque).click();
  await expect(form.locator('[name=offre]')).toHaveValue(autre);
  await expect(form.locator('[name=date]')).toHaveValue(date);
  await expect(form.locator('[name=heure]')).toHaveValue("16:00");
  await form.getByLabel("Nom").fill("Bureau " + marque);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill("079 000 00 02");
  await form.getByRole("button",{name:"Enregistrer",exact:true}).click();
  for (const premiere of [true,false]) {
    await page.getByRole("link",{name:"Modifier",exact:true}).click();
    const modifier = page.getByRole("form", { name: "Modifier la réservation" }).filter({ visible: true });
    await expect(modifier).toBeVisible();
    const adultes = modifier.getByLabel("Combien (adultes)");
    if (premiere) await adultes.fill("5");
    else {
      await expect(adultes).toHaveValue("5");
      await modifier.getByLabel("Remarque (facultatif)").fill("Terrasse");
    }
    await modifier.getByRole("button",{name:"Enregistrer",exact:true}).click();
    await expect(modifier).toBeHidden();
    await expect(page.getByText("5 adultes",{exact:true}).filter({visible:true})).toBeVisible();
  }
  await page.getByRole("link",{name:"Annuler",exact:true}).click();
  await expect(page.locator('a[href^="tel:"]').filter({ visible: true })).toBeVisible();
  await page.getByText("Météo", { exact: true }).click();
  await page.getByRole("button",{name:"Annuler la réservation"}).click();
  await expect(page.getByText("Réservation annulée. Aucun message n\'est envoyé au visiteur.")).toBeVisible();
});

test("les visiteurs se cherchent pendant la frappe, et vider le champ rend toute la liste", async ({ page }) => {
  await page.goto("/cave/trois-murets/visiteurs");
  const recherche = page.getByRole("searchbox", { name: "Chercher un visiteur" });
  const lignes = page.locator(".ec-list.cards > li");
  const tous = await lignes.count();
  expect(tous).toBeGreaterThan(1);
  await expect(async () => {
    await recherche.fill("");
    await recherche.pressSequentially("personne ne s'appelle ainsi");
    await expect(page.getByText(/^Aucun visiteur pour/)).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await recherche.fill("");
  await expect(lignes).toHaveCount(tous);
  await expect(page).toHaveURL(/\/visiteurs$/);
});

test("la recherche est directement accessible dans l’agenda et la liste", async ({ page }) => {
  await page.goto(CAVE + "/agenda");
  await page.getByRole("link", { name: "Rechercher une réservation" }).click();
  const recherche = page.getByRole("searchbox", { name: "Chercher dans les réservations" });
  await expect(recherche).toBeInViewport();
  await page.getByRole("link", { name: "Rechercher", exact: true }).click();
  await recherche.fill("000 00 02");
  await recherche.press("Enter");
  await expect(page.getByRole("link", { name: "Bureau " + marque }).first()).toBeVisible();
});

/* E3 — L'heure libre : la cave recopie son carnet, l'heure notée ne saute jamais. */
const plus = (jour: string, n: number) => new Date(Date.parse(jour) + n * 86_400_000).toISOString().slice(0, 10);
/** Le prochain samedi où la cave de démonstration est ouverte, comme le dimanche qui suit. */
const samediOuvert = () => {
  let d = jourOuvert(2);
  while (new Date(d).getUTCDay() !== 6 || estFerme(d) || estFerme(plus(d, 1))) d = plus(d, 1);
  return d;
};
/** Dans la feuille « Choisir le jour » de la saisie. */
async function choisirJour(page: Page, date: string) {
  await page.getByRole("button", { name: "Autre date" }).click();
  const jour = page.locator(`dialog[open] [data-date="${date}"]`);
  for (let i = 0; i < 30 && !(await jour.count()); i++) await page.getByRole("button", { name: "Mois suivant" }).click();
  await jour.click();
}
let libreId = "";
let ficheLibre = "";
const jean = `Jean Rey ${marque}`;

test("heure libre : 8 personnes samedi à 14:30, sans l'ouvrir aux visiteurs", async ({ page }) => {
  const samedi = samediOuvert();
  // Une offre qui ne se réserve que ce samedi à 15:00.
  libreId = await creerOffreEnEtapes(page, CAVE, { titre: `Heure libre e2e ${marque}`, dates: [{ date: samedi, heure: "15:00" }] });
  await page.goto(`${CAVE}/reservations/nouvelle?o=${libreId}`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" });
  await form.getByRole("button", { name: /^Autre heure le/ }).click();
  // La feuille s'ouvre d'elle-même : pas de deuxième toucher.
  await taperHeure(page, "14:30");
  await expect(form.getByText(/L'heure de 15\sh reste ouverte en ligne/)).toBeVisible();
  await form.getByLabel("Combien (adultes)").fill("8");
  await form.getByLabel("Nom").fill(jean);
  await sansDefilementHorizontal(page);
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: jean })).toBeVisible();
  ficheLibre = page.url().split("?")[0];
  await expect(page.getByRole("definition").filter({ hasText: ", 14:30" })).toBeVisible();

  await page.goto(`${CAVE}/agenda?v=jour&d=${samedi}`);
  const carte = page.locator(`[data-c-offre="${libreId}"][data-c-heure="14:30"]`);
  await expect(carte.getByRole("link", { name: jean })).toBeVisible();
  await expect(carte.getByText("Hors horaires")).toBeVisible();
  await expect(carte.getByRole("button", { name: /Bloquer/ })).toHaveCount(0);
  await expect(page.locator(`[data-c-offre="${libreId}"][data-c-heure="15:00"]`).getByText("Hors horaires")).toHaveCount(0);
  await sansDefilementHorizontal(page);
  await page.goto(`${CAVE}/agenda?v=semaine&d=${samedi}`);
  await expect(page.locator(`[data-c-offre="${libreId}"][data-c-heure="14:30"]`).getByText("Hors horaires")).toBeVisible();

  await page.goto(`/r/trois-murets?offre=${libreId}&mois=${samedi.slice(0, 7)}&date=${samedi}`);
  await expect(page.getByText("15:00").first()).toBeVisible();
  await expect(page.getByText("14:30")).toHaveCount(0);
});

test("heure libre : passer de 8 à 10 garde 14:30", async ({ page }) => {
  await page.goto(`${ficheLibre}/modifier`);
  const form = page.getByRole("form", { name: "Modifier la réservation" });
  await expect(form.getByRole("radio", { name: /à\s14\sh\s30, hors horaire$/ })).toBeChecked();
  await form.getByLabel("Combien (adultes)").fill("10");
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText("10 adultes", { exact: true })).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: ", 14:30" })).toBeVisible();
});

test("heure libre : dimanche à 15:00, et une date au-delà de l'horizon des visiteurs", async ({ page }) => {
  for (const [date, heure] of [[plus(samediOuvert(), 1), "15:00"], [jourOuvert(250), "17:00"]]) {
    await page.goto(`${CAVE}/reservations/nouvelle?o=${libreId}`);
    const form = page.getByRole("form", { name: "Nouvelle réservation" });
    await choisirJour(page, date);
    await expect(form.locator(".nr-phrase")).toContainText(/quelle heure/);
    await expect(form.getByRole("button", { name: "Enregistrer", exact: true })).toBeDisabled();
    await form.getByRole("button", { name: "Choisir l'heure" }).click();
    await taperHeure(page, heure);
    await form.getByLabel("Nom").fill(`${heure} ${marque}`);
    await sansDefilementHorizontal(page);
    await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: `${heure} ${marque}` })).toBeVisible();
    await page.goto(`${CAVE}/agenda?v=jour&d=${date}`);
    await expect(page.locator(`[data-c-offre="${libreId}"][data-c-heure="${heure}"]`).getByRole("link", { name: `${heure} ${marque}` })).toBeVisible();
  }
});

/* E3.1 — Le réseau coupe au moment d'enregistrer (la vigne) : la saisie reste, jamais deux réservations. */
/** Un numéro par visiteur, neuf à chaque lancement : un numéro déjà connu rouvrirait la fiche d'avant. */
const numero = (n: number) => `07${n}${String(marque).slice(-7)}`;
async function remplir(page: Page, visiteur: string, contact = "") {
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${jourOuvert(80)}&h=16:00`, { waitUntil: "networkidle" });
  const form = page.getByRole("form", { name: "Nouvelle réservation" });
  await form.getByLabel("Nom").fill(visiteur);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(contact);
  await form.getByLabel("Remarque (facultatif)").fill("Terrasse");
  return { form, enregistrer: () => form.getByRole("button", { name: "Enregistrer", exact: true }).click() };
}
async function uneSeule(page: Page, visiteur: string) {
  await page.goto(`${CAVE}/reservations?f=toutes&q=${encodeURIComponent(visiteur)}`);
  await expect(page.getByRole("link", { name: visiteur })).toHaveCount(1);
}

test("réseau coupé avant l'envoi : la saisie reste, puis s'enregistre au retour du réseau", async ({ page, context }) => {
  const visiteur = `Hors ligne ${marque}`;
  const { form, enregistrer } = await remplir(page, visiteur);
  await context.setOffline(true);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(numero(5));
  await enregistrer();
  await expect(form.getByRole("alert")).toContainText("Le réseau a coupé : la réservation n'est pas confirmée.");
  await expect(form.getByLabel("Nom")).toHaveValue(visiteur);
  await expect(form.getByLabel("Téléphone, e-mail ou les deux")).toHaveValue(numero(5));
  await expect(form.getByLabel("Remarque (facultatif)")).toHaveValue("Terrasse");
  await expect(form.locator("[name=heure]")).toHaveValue("16:00");
  await sansDefilementHorizontal(page);
  await context.setOffline(false);
  await enregistrer();
  await expect(page.getByRole("heading", { level: 1, name: visiteur })).toBeVisible();
  await expect(page.locator(".ec-toast")).toContainText(`Tu as inscrit ${visiteur} `);
  await expect(page.getByText(/réseau a coupé/)).toHaveCount(0);
  await uneSeule(page, visiteur);
});

test("réponse perdue après l'enregistrement : le second essai retrouve la réservation, une seule existe", async ({ page }) => {
  const visiteur = `Réponse perdue ${marque}`;
  const { form, enregistrer } = await remplir(page, visiteur);
  // Le serveur reçoit et enregistre, mais sa réponse n'arrive jamais.
  let perdues = 0;
  await page.route("**/reservations/nouvelle**", async (route) => {
    // Seul le formulaire enregistré part en « multipart » : la recherche de doublon, elle, garde sa réponse.
    const formulaire = route.request().headers()["content-type"]?.startsWith("multipart/form-data");
    if (route.request().method() !== "POST" || !formulaire || perdues) return route.fallback();
    perdues++;
    await route.fetch({ maxRedirects: 0 });
    await route.abort("connectionreset");
  });
  await enregistrer();
  await expect(form.getByRole("alert")).toContainText("Le réseau a coupé");
  expect(perdues).toBe(1);
  // Une recherche de visiteur entre les deux essais ne change pas la clé de la saisie.
  const recherche = page.waitForResponse((r) => r.request().method() === "POST");
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(numero(6));
  await recherche;
  await enregistrer();
  await expect(page.getByRole("heading", { level: 1, name: visiteur })).toBeVisible();
  await expect(page.getByText("Déjà enregistrée au premier envoi. Si tu as changé quelque chose après la coupure, ce n'est pas repris : vérifie-la.")).toBeVisible();
  await uneSeule(page, visiteur);

  // Un autre client mis dans la même saisie après la coupure : l'écran montre la première, puis enregistre la seconde.
  const [arrive, remplacant] = [`Arrivé ${marque}`, `Remplaçant ${marque}`];
  perdues = 0;
  const saisi = await remplir(page, arrive, numero(9));
  await saisi.enregistrer();
  // Le premier envoi est arrivé : l'écran prévient aussi d'un doublon.
  await expect(form.getByRole("alert").filter({ hasText: "Le réseau a coupé" })).toBeVisible();
  await form.getByLabel("Nom").fill(remplacant);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill("");
  await saisi.enregistrer();
  await expect(form.getByRole("alert").filter({ hasText: `Ton premier envoi était arrivé : ${arrive}` })).toBeInViewport();
  await sansDefilementHorizontal(page);
  if (process.env.CAPTURE) await page.screenshot({ path: process.env.CAPTURE });
  await saisi.enregistrer();
  await expect(page.getByRole("heading", { level: 1, name: remplacant })).toBeVisible();
  await uneSeule(page, arrive);
  await uneSeule(page, remplacant);

  // Quitter l'écran après la coupure, puis y revenir par le lien : la saisie revient avec sa clé.
  const parti = `Parti puis revenu ${marque}`;
  perdues = 0;
  await page.locator('a[href$="/reservations/nouvelle"]').filter({ visible: true }).first().click();
  const ici = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  // Les autres parcours ont pu remplir ce créneau.
  const valider = async () => {
    const forcer = ici.getByLabel("Inscrire quand même");
    if (await forcer.count()) await forcer.check();
    await ici.locator('button[type="submit"]').click();
  };
  // L'événement de ces parcours et sa dernière date montrée : ce qui est proposé d'office dépend des autres parcours (son événement, ses heures, ses places).
  const choisir = async () => {
    await ici.locator('[name="choix-evenement"]').first().waitFor({ state: "attached" });
    const autres = ici.getByRole("button", { name: /^Voir (les \d+ autres événements|l'autre événement)$/ });
    if (await autres.count()) await autres.click();
    await ici.locator("label", { has: page.locator(`[name="choix-evenement"][value="${offreId}"]`) }).click();
    await ici.locator("label", { has: page.locator('[name="choix-rdv"]') }).filter({ hasText: /places/ }).last().click();
  };
  await choisir();
  await ici.getByLabel("Nom").fill(parti);
  await valider();
  await expect(ici.getByRole("alert")).toContainText("Le réseau a coupé");
  await page.locator("a.backlink").filter({ visible: true }).click();
  await page.locator('a[href$="/reservations/nouvelle"]').filter({ visible: true }).first().click();
  await expect(ici.getByLabel("Nom")).toHaveValue(parti);
  await valider();
  await expect(page.getByText("Déjà enregistrée au premier envoi. Si tu as changé quelque chose après la coupure, ce n'est pas repris : vérifie-la.")).toBeVisible();
  await uneSeule(page, parti);

  // La saisie suivante est neuve : elle ne retombe pas sur la réservation d'avant.
  const suivante = `Suivante ${marque}`;
  await page.locator('a[href$="/reservations/nouvelle"]').filter({ visible: true }).first().click();
  await expect(ici.getByLabel("Nom")).toHaveValue("");
  await choisir();
  await ici.getByLabel("Nom").fill(suivante);
  await valider();
  await expect(page.locator(".ec-toast")).toContainText(`Tu as inscrit ${suivante} `);
  await uneSeule(page, suivante);
});

test("e-mail incomplet refusé, la saisie reste ; téléphone et e-mail ensemble vont dans la fiche", async ({ page }) => {
  const visiteur = `Deux contacts ${marque}`;
  const { form, enregistrer } = await remplir(page, visiteur, "jean.rey@gmial");
  await enregistrer();
  await expect(form.getByRole("alert")).toContainText("Cette adresse e-mail n'est pas complète (exemple : nom@domaine.ch).");
  // Entier à l'écran, au-dessus de la barre du bas.
  await expect.poll(async () => { const b = (await form.getByRole("alert").boundingBox())!; return b.y > 0 && b.y + b.height < 760; }).toBe(true);
  await expect(form.getByLabel("Nom")).toHaveValue(visiteur);
  await expect(form.getByLabel("Téléphone, e-mail ou les deux")).toHaveValue("jean.rey@gmial");
  await sansDefilementHorizontal(page);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(`${numero(7)} et deux.${marque}@example.com`);
  await enregistrer();
  await expect(page.getByRole("heading", { level: 1, name: visiteur })).toBeVisible();
  await expect(page.getByText(`deux.${marque}@example.com`).first()).toBeVisible();
  await expect(page.locator(`a[href="tel:+41${numero(7).slice(1)}"]`).filter({ visible: true }).first()).toBeVisible();

  // Même contrôle dans la fiche du visiteur, sans perdre la correction en cours.
  await page.goto(`${CAVE}/visiteurs?q=${encodeURIComponent(visiteur)}`);
  await page.getByRole("link", { name: visiteur }).click();
  const fiche = page.locator("form").filter({ has: page.locator('[name="telephone"]') });
  await fiche.getByLabel("E-mail").fill("jean.rey@gmial");
  await fiche.getByLabel("Téléphone").fill(numero(8));
  await fiche.getByRole("button", { name: "Enregistrer" }).click();
  await expect(fiche.getByRole("alert")).toContainText("Cette adresse e-mail n'est pas complète");
  await expect(fiche.getByLabel("E-mail")).toHaveValue("jean.rey@gmial");
  await expect(fiche.getByLabel("Téléphone")).toHaveValue(numero(8));
  await fiche.getByLabel("E-mail").fill(`deux.${marque}@example.com`);
  await fiche.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Coordonnées enregistrées.")).toBeVisible();
});

test("recopier son carnet : aucune confirmation, la fiche le dit, et la case reste cochée à la ligne suivante", async ({ page }) => {
  const client = `Carnet e2e ${Date.now()}`;
  const ouvrir = async () => {
    await page.goto(`${CAVE}/reservations/nouvelle?o=${offreId}&d=${demain()}`);
    return page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  };
  let form = await ouvrir();
  const carnet = () => form.getByRole("checkbox", { name: "Ne pas envoyer de confirmation" });
  await expect(carnet()).not.toBeChecked();
  await toucherHeure(form, "16");
  await form.getByLabel("Nom").fill(client);
  await form.getByLabel("Téléphone, e-mail ou les deux").fill(`carnet.${Date.now()}@example.com`);
  await carnet().check();
  await sansDefilementHorizontal(page);
  await form.getByRole("button", { name: "Enregistrer sans confirmation" }).click();
  await expect(page.getByRole("heading", { level: 1, name: client })).toBeVisible();
  await expect(page.getByText("Réservation recopiée du carnet : confirmation non envoyée")).toBeVisible();
  await expect(page.getByText(/rien n'est parti/)).toHaveCount(0);
  form = await ouvrir();
  await expect(carnet()).toBeChecked();
  await expect(form.getByText("Toujours coché : tu recopies ton carnet.")).toBeVisible();
});

test("au téléphone, une étape faite se replie dans la phrase ; à l'ordinateur, tout reste visible", async ({ page }) => {
  await page.goto(`${CAVE}/reservations/nouvelle`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  const evenements = form.getByRole("group", { name: "Événement" });
  const dates = form.getByRole("group", { name: "Prochaines dates" });
  const phrase = form.locator(".nr-phrase p");
  await expect(evenements).toBeVisible();
  await expect(page.getByRole("link", { name: "Le dire à l'assistant" })).toBeHidden();
  await evenements.getByText("Dégustation des cépages autochtones").click();
  await expect(evenements).toBeHidden();
  await expect(phrase).toBeFocused();
  await dates.locator("label").nth(3).click();
  await expect(dates).toBeHidden();
  await expect(phrase).toBeFocused();
  await expect(phrase).toBeInViewport();
  await expect(form.getByLabel("Nom")).toBeInViewport();
  await sansDefilementHorizontal(page);
  // Les flèches du clavier parcourent la liste sans la replier.
  await form.getByRole("button", { name: "Changer" }).click();
  await expect(evenements).toBeVisible();
  await dates.locator("input:checked").press("ArrowRight");
  await expect(dates).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await dates.locator("label").nth(1).click();
  await expect(evenements).toBeVisible();
  await expect(dates).toBeVisible();
  await expect(form.getByRole("button", { name: "Changer" })).toBeHidden();
  await expect(form.locator('button[type="submit"]')).toBeInViewport();
  await expect(page.getByRole("link", { name: "Le dire à l'assistant" })).toBeVisible();
});

test("le prix d'une option change pendant l'appel : la saisie reste, l'option se choisit à nouveau", async ({ page, context }) => {
  const offre = await offreReservable(page, `Avec option e2e ${Date.now()}`);
  const autre = await context.newPage();
  const option = async (prix: string) => {
    await autre.goto(`${CAVE}/offres/${offre}`);
    if (!(await autre.getByLabel("Prix de l'option en CHF").count())) await autre.getByRole("button", { name: "Ajouter une option" }).click();
    await autre.getByLabel("Nom de l'option").fill("Planchette");
    await autre.getByLabel("Prix de l'option en CHF").fill(prix);
    await autre.getByRole("button", { name: "Enregistrer", exact: true }).filter({ visible: true }).first().click();
    await expect(autre.getByText("Offre enregistrée.")).toBeVisible();
  };
  await option("18");
  await page.goto(`${CAVE}/reservations/nouvelle?o=${offre}&d=${demain()}&h=11:00`);
  const form = page.getByRole("form", { name: "Nouvelle réservation" }).filter({ visible: true });
  await form.getByLabel("Nom").fill(`Option e2e ${marque}`);
  await form.getByText("Options", { exact: true }).click();
  await form.getByLabel("Quantité : Planchette").fill("1");
  await option("21");
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(form.getByText("Les options de cette offre viennent de changer.", { exact: false })).toBeVisible();
  await expect(form.getByLabel("Nom")).toHaveValue(`Option e2e ${marque}`);
  await expect(form.getByText("21 CHF", { exact: true })).toBeVisible();
  await form.getByLabel("Quantité : Planchette").fill("1");
  await form.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByText(/1 × Planchette \(21 CHF\)/)).toBeVisible();
});
