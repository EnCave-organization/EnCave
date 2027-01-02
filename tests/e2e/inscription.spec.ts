import { ajouterHeure } from "./aide-offre";
import { Pool } from "pg";
import { expect, test, type Page } from "@playwright/test";
import { seConnecter, seulSurLeCompte } from "./aide-connexion";

/**
 * D-099 — Inscription en libre-service : Entrer (le même écran que la connexion), le code à 6 cases,
 * « Ouvrir ma cave ». Adresses « .example » (jamais de boîte) : avec ENCAVE_DEMO=oui, le code s'affiche.
 * Une adresse IP au hasard par passage : les limites par IP restent actives sans s'user d'un passage à l'autre.
 */
const IP = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const MARQUE = Date.now().toString(36);

test.describe("inscription des caves (D-099)", () => {
  test.use({ storageState: { cookies: [], origins: [] }, extraHTTPHeaders: { "x-forwarded-for": IP } });

  let n = 0;
  const adresse = () => `claire-${MARQUE}-${++n}@inscription.example`;

  async function demanderCode(page: Page, chemin: string, email: string): Promise<string> {
    await page.goto(chemin);
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const bandeau = page.getByText(/ton code est \d{3} \d{3}/);
    await expect(bandeau).toBeVisible();
    return (await bandeau.textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
  }

  /** Colle le code dans la première case, comme on le fait depuis un message ou le clavier du téléphone. */
  async function collerCode(page: Page, code: string) {
    await page.getByLabel("Chiffre 1 sur 6").focus();
    await page.evaluate((c) => {
      const dt = new DataTransfer();
      dt.setData("text", c);
      document.activeElement!.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
    }, code);
  }

  /** Une adresse neuve, confirmée par son code : on arrive sur « Ouvrir ma cave ». */
  async function arriverSurOuvrir(page: Page) {
    const code = await demanderCode(page, "/inscription", adresse());
    await collerCode(page, code);
    await expect(page.getByRole("heading", { name: "Bienvenue. Retrouve ta cave" })).toBeVisible();
  }

  test("/connexion et /inscription ont chacune leur titre, sans défilement horizontal", async ({ page }) => {
    for (const chemin of ["/connexion", "/inscription"]) {
      await page.goto(chemin);
      await expect(page.getByRole("heading", { name: chemin === "/inscription" ? "Ouvre ta cave" : "Entre dans ta cave" })).toBeVisible();
      const taille = await page.getByRole("button", { name: "Recevoir mon code" }).boundingBox();
      expect(Math.round((taille?.height ?? 0) * 100) / 100).toBeGreaterThanOrEqual(44);
      await expect(page.getByRole("button", { name: "Recevoir mon code" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${chemin} déborde`).toBe(true);
    }
  });

  test("une adresse inconnue : le code collé dans les 6 cases mène à « Ouvrir ma cave », sans toucher « Entrer »", async ({ page }) => {
    await arriverSurOuvrir(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test("un mauvais code : message sous les cases, cases en rouge", async ({ page }) => {
    const code = await demanderCode(page, "/inscription", adresse());
    await collerCode(page, code === "000000" ? "111111" : "000000");
    await expect(page.getByRole("alert").filter({ hasText: "Ce n'est pas le bon code. Encore 4 essais." })).toBeVisible();
    await expect(page.getByLabel("Chiffre 1 sur 6")).toHaveAttribute("aria-invalid", "true");
  });

  test("claire@trois-murets.example par /inscription arrive dans Aujourd'hui de sa cave", async ({ page }) => {
    await seulSurLeCompte("claire@trois-murets.example", async () => {
      const code = await demanderCode(page, "/inscription", "claire@trois-murets.example");
      await collerCode(page, code);
      await expect(page).toHaveURL(/\/cave\/trois-murets\/aujourdhui/);
    });
  });

  test("/inscription/cave sans session renvoie vers /inscription", async ({ page }) => {
    await page.goto("/inscription/cave");
    await expect(page).toHaveURL(/\/inscription$/);
  });

  test("« Caves à valider » (D-161) : on y revient après le code, mais une autre adresse n'y voit aucune cave", async ({ page }) => {
    const code = await demanderCode(page, "/valider", adresse());
    await collerCode(page, code);
    await expect(page.getByRole("heading", { name: "Page réservée à EnCave" })).toBeVisible();
    await expect(page).toHaveURL(/\/valider$/);
    await expect(page.getByRole("button", { name: /Valider la cave/ })).toHaveCount(0);
    await page.getByRole("button", { name: "Changer d'adresse" }).click();
    await expect(page).toHaveURL(/\/connexion\?suite=%2Fvalider$/);
    await expect(page.getByLabel("Adresse e-mail")).toBeVisible();
  });

  test("chercher « fully » et choisir une fiche remplit les champs, qui restent modifiables", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByLabel("Nom ou commune de ta cave").fill("fully");
    const fiche = page.locator(".ouvrir-resultat:not([disabled])").first();
    await expect(fiche).toBeVisible();
    expect(await page.locator(".ouvrir-resultat").count()).toBeLessThanOrEqual(8);
    const nomFiche = (await fiche.locator("b").textContent())!;
    await fiche.click();
    await expect(page.getByLabel("Nom de la cave")).toHaveValue(nomFiche);
    await expect(page.getByLabel("Commune")).toHaveValue("Fully");
    await expect(page.getByLabel("Ton prénom")).toBeFocused();
    await page.getByLabel("Commune").fill("Fully (Valais)");
    await expect(page.getByLabel("Commune")).toHaveValue("Fully (Valais)");
  });

  test("« Pas la bonne adresse ? » ferme la session et ramène à l'écran de connexion (2.6)", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: /Pas la bonne adresse/ }).click();
    await expect(page).toHaveURL(/\/connexion/);
    await expect(page.getByRole("heading", { name: "Entre dans ta cave" })).toBeVisible();
    // La session est bien partie : on n'est pas renvoyé à « Ouvrir ma cave ».
    await page.goto("/inscription/cave");
    await expect(page).toHaveURL(/\/inscription$/);
  });

  test("« Voir plus de caves » ajoute la page suivante sans doublon", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByLabel("Nom ou commune de ta cave").fill("cave");
    const plus = page.getByRole("button", { name: "Voir plus de caves" });
    await expect(plus).toBeVisible();
    const avant = await page.locator(".ouvrir-resultat").count();
    await plus.click();
    await expect.poll(() => page.locator(".ouvrir-resultat").count()).toBeGreaterThan(avant);
    const noms = await page.locator(".ouvrir-resultat b").allTextContents();
    expect(new Set(noms).size).toBe(noms.length);
  });

  test("« Ma cave n'est pas dans la liste » : champs vides, curseur sur le nom", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await expect(page.getByLabel("Nom de la cave")).toHaveValue("");
    await expect(page.getByLabel("Nom de la cave")).toBeFocused();
  });

  test("sans cocher les conditions : un message, et rien n'est créé", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await page.getByLabel("Nom de la cave").fill(`Cave Sans Case ${MARQUE}`);
    await page.getByLabel("Commune").fill("Fully");
    await page.getByLabel("Ton prénom").fill("Claire");
    await page.getByLabel("Ton nom").fill("Dorsaz");
    await page.getByRole("button", { name: "Ouvrir ma cave" }).click();
    await expect(page.getByText("Coche la case pour ouvrir ta cave.")).toBeVisible();
    await expect(page).toHaveURL(/\/inscription\/cave/);
    // Les valeurs saisies sont gardées.
    await expect(page.getByLabel("Nom de la cave")).toHaveValue(`Cave Sans Case ${MARQUE}`);
    // Aucune cave n'a été créée : la personne n'a toujours accès à aucune cave, elle revient ici.
    await page.goto(`/cave/sans-case-${MARQUE}/aujourdhui`);
    await expect(page).toHaveURL(/\/inscription\/cave$/);
  });

  test("les conditions et la confidentialité s'ouvrent dans un nouvel onglet", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    const [onglet] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "conditions d'utilisation" }).click()]);
    await expect(onglet.getByRole("heading", { name: "Conditions d'utilisation" })).toBeVisible();
    await expect(onglet.getByRole("heading", { name: "Qui édite EnCave" })).toBeVisible();
    await onglet.close();
    const [onglet2] = await Promise.all([page.waitForEvent("popup"), page.getByRole("link", { name: "politique de confidentialité" }).click()]);
    await expect(onglet2.getByRole("heading", { name: "Politique de confidentialité" })).toBeVisible();
  });

  test("l'envoi complet ouvre la cave de la personne et la mène aux premiers pas, 1 sur 4", async ({ page }) => {
    await arriverSurOuvrir(page);
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await page.getByLabel("Nom de la cave").fill(`Cave Essai ${MARQUE}`);
    await page.getByLabel("Commune").fill("Fully");
    await page.getByLabel("Site web").fill("www.essai-inscription.example");
    await page.getByLabel("Ton prénom").fill("Claire");
    await page.getByLabel("Ton nom").fill("Dorsaz");
    await page.getByLabel(/J'accepte les/).check();
    await page.getByRole("button", { name: "Ouvrir ma cave" }).click();
    await expect(page).toHaveURL(new RegExp(`/premiers-pas/essai-${MARQUE}/cave$`));
    await expect(page.getByText("Premiers pas : 1 sur 4")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Ta cave" })).toBeVisible();
    await sansDefilement(page);
    // La connexion par code affiché exige une démo. Reproduire ensuite une inscription réelle.
    const slug = "essai-" + MARQUE;
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      await pool.query("update caves set demonstration = false, validation = 'en_attente' where slug = $1", [slug]);
    } finally {
      await pool.end();
    }
    // La cave existe : son Aujourd'hui s'ouvre, avec la carte du premier jour.
    await page.goto(`/cave/essai-${MARQUE}/aujourdhui`);
    await expect(page.getByRole("heading", { name: "Publie ta première offre" })).toBeVisible();
    await expect(page.getByText(/Ta cave est en cours de vérification/)).toBeVisible();
    await expect(page.getByText(/Tes messages aux visiteurs restent en attente/)).toBeVisible();
    await page.goto("/premiers-pas/" + slug + "/lien");
    await expect(page.getByRole("heading", { name: "Ton lien est en attente" })).toBeVisible();
    for (const fin of ["/module.json", "/llms.txt"]) {
      expect((await page.request.get("/r/" + slug + fin)).status()).toBe(404);
    }
    for (const fin of ["", "/conditions"]) {
      await page.goto("/r/" + slug + fin);
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    }
    await page.goto("/cave/" + slug + "/offres/nouvelle");
    await page.getByLabel("Titre", { exact: true }).fill("Dégustation");
    await page.getByRole("button", { name: "Continuer" }).click();
    await page.getByRole("button", { name: "Continuer" }).click();
    // E8.7 : une cave qui ne peut pas encaisser en ligne ne voit que les paiements qui marchent.
    await expect(page.getByText("Paiement sur place", { exact: true })).toBeVisible();
    for (const mode of ["Acompte en ligne", "Paiement complet en ligne"]) await expect(page.getByText(mode, { exact: true })).toHaveCount(0);
    await page.goto(`/cave/${slug}/plus`);
    await expect(page.locator("#main").getByRole("link", { name: "Réservations" })).toBeVisible();
    await expect(page.getByText("Paiements", { exact: true })).toHaveCount(0);
    // Chaque entrée de « Pour aller plus loin » ouvre un écran.
    const entrees = page.locator(".liste-loin li");
    await page.goto(`/cave/${slug}/aujourdhui`);
    await expect(entrees.first()).toBeVisible();
    const titres = await entrees.locator("b").allInnerTexts();
    expect(titres).toEqual(["Mettre ta première offre en ligne", "Ajouter ton équipe", "Mettre le module sur ton site", "Relire tes messages"]);
    for (const titre of titres) {
      await page.goto(`/cave/${slug}/aujourdhui`);
      await entrees.filter({ hasText: titre }).locator("a, button").click();
      await expect(page).not.toHaveURL(/aujourdhui/);
      await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
      await expect(page.getByText("Cet écran n'a pas pu s'afficher")).toHaveCount(0);
    }
  });
});

/* ---------- Les quatre premiers pas et le premier jour (D-099) ---------- */

const sansDefilement = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), "défilement horizontal").toBe(true);

test.describe("premiers pas (D-099)", () => {
  test.use({ storageState: { cookies: [], origins: [] }, extraHTTPHeaders: { "x-forwarded-for": IP } });
  test.describe.configure({ mode: "serial" });

  let n = 100;
  const adresse = () => `marie-${MARQUE}-${++n}@premiers-pas.example`;

  async function demanderCode(page: Page, email: string): Promise<string> {
    await page.goto("/inscription");
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const bandeau = page.getByText(/ton code est \d{3} \d{3}/);
    await expect(bandeau).toBeVisible();
    return (await bandeau.textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
  }

  /** Une cave neuve, ouverte à la main : on arrive sur le pas 1. */
  async function ouvrirUneCave(page: Page, nom: string): Promise<string> {
    const code = await demanderCode(page, adresse());
    await page.getByLabel("Chiffre 1 sur 6").fill(code);
    await expect(page.getByRole("heading", { name: "Bienvenue. Retrouve ta cave" })).toBeVisible();
    await page.getByRole("button", { name: "Ma cave n'est pas dans la liste" }).click();
    await page.getByLabel("Nom de la cave").fill(nom);
    await page.getByLabel("Commune").fill("Fully");
    await page.getByLabel("Ton prénom").fill("Marie");
    await page.getByLabel("Ton nom").fill("Carron");
    await page.getByLabel(/J'accepte les/).check();
    await page.getByRole("button", { name: "Ouvrir ma cave" }).click();
    await expect(page.getByText("Premiers pas : 1 sur 4")).toBeVisible();
    return new URL(page.url()).pathname.split("/")[2];
  }

  /** Une pastille (langue, jour) : on touche son texte, comme la cave. */
  const puce = (page: Page, texte: string) => page.locator("label.ec-chip:visible", { hasText: texte });
  const continuer = (page: Page) => page.getByRole("button", { name: "Continuer" }).click();

  test("parcours complet : modèle, horaires, lien copié, cave ouverte, offre réservable, en moins de 5 minutes", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const erreursConsole: string[] = [];
    page.on("pageerror", (e) => erreursConsole.push(e.message));
    page.on("console", (m) => m.type() === "error" && erreursConsole.push(m.text()));
    const debut = Date.now();
    const slug = await ouvrirUneCave(page, `Cave Premiers Pas ${MARQUE}`);

    // Pas 1 : langues, jours, adresse ; tout est prérempli, on continue.
    await expect(page.getByLabel("Adresse de la cave")).toHaveValue("Fully");
    await sansDefilement(page);
    await continuer(page);

    // Pas 2 : le modèle 2 remplit les champs ; les boutons règlent la durée et les places ; sans titre, l'erreur est dans le champ.
    await expect(page.getByText("Premiers pas : 2 sur 4")).toBeVisible();
    await page.getByRole("button", { name: /Visite de la cave et dégustation/ }).click();
    await expect(page.getByLabel("Titre")).toHaveValue("Visite de la cave et dégustation");
    await expect(page.getByLabel("Prix par personne")).toHaveValue("35");
    await expect(page.getByLabel("Durée", { exact: true })).toHaveText("1 h 30");
    await expect(page.getByLabel("Places", { exact: true })).toHaveText("8");
    await page.getByRole("button", { name: "Plus de places" }).click();
    await expect(page.getByLabel("Places", { exact: true })).toHaveText("9");
    await page.getByRole("button", { name: "Moins de places" }).click();
    await page.getByRole("button", { name: "Moins long" }).click();
    await expect(page.getByLabel("Durée", { exact: true })).toHaveText("1 h 15");
    await page.getByRole("button", { name: "Plus long" }).click();
    await page.getByLabel("Titre").fill("");
    await continuer(page);
    await expect(page.getByText("Donne un titre à ton offre.")).toBeVisible();
    await expect(page.getByLabel("Titre")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByLabel("Prix par personne")).toHaveValue("35");
    await sansDefilement(page);
    await page.getByLabel("Titre").fill("Visite de la cave et dégustation");
    await continuer(page);

    // Pas 3 : jeudi à samedi, 10:00 et 16:00 viennent du modèle ; le résumé le dit.
    await expect(page.getByText("Premiers pas : 3 sur 4")).toBeVisible();
    for (const j of ["Jeudi", "Vendredi", "Samedi"]) await expect(page.getByRole("checkbox", { name: j })).toBeChecked();
    await expect(page.getByRole("status").filter({ hasText: "Le premier rendez-vous finit" })).toHaveText("Du jeudi au samedi à 10 h et à 16 h. Jusqu'à 8 personnes à chaque fois. Le premier rendez-vous finit à 11 h 30.");
    await sansDefilement(page);
    await continuer(page);

    // Pas 4 : le lien, le code QR, « Copier le lien ».
    await expect(page.getByText("Premiers pas : 4 sur 4")).toBeVisible();
    await expect(page.getByText(`localhost:3000/r/${slug}`)).toBeVisible();
    await expect(page.getByRole("img", { name: "Code QR de ta page de réservation" })).toBeVisible();
    await sansDefilement(page);
    await page.getByRole("button", { name: "Copier le lien" }).click();
    await expect(page.getByText("Lien copié.")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`http://localhost:3000/r/${slug}`);

    // La mesure : lien_copie_le est posé, moins de 5 minutes après l'ouverture de la cave.
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
      await expect
        .poll(async () => (await pool.query("select extract(epoch from (lien_copie_le - creee_le)) as s from caves where slug = $1", [slug])).rows[0]?.s ?? null)
        .not.toBeNull();
      const { rows } = await pool.query("select extract(epoch from (lien_copie_le - creee_le)) as s, origine from caves where slug = $1", [slug]);
      expect(Number(rows[0].s)).toBeLessThan(300);
      expect(rows[0].origine).toBe("inscription");
    } finally {
      await pool.end();
    }

    // Aujourd'hui : la cave est ouverte aux réservations.
    await page.getByRole("link", { name: "Aller à Aujourd'hui" }).click();
    await expect(page).toHaveURL(new RegExp(`/cave/${slug}/aujourdhui`));
    await expect(page.getByRole("heading", { name: "Ta cave est ouverte aux réservations" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copier mon lien" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pour aller plus loin" })).toBeVisible();
    await sansDefilement(page);

    // Côté visiteur : l'offre est réservable, avec des créneaux.
    await page.goto(`/r/${slug}`);
    const offre = page.locator(".mod-offer").filter({ hasText: "Visite de la cave et dégustation" });
    await expect(offre).toBeVisible();
    await offre.click();
    await expect(page.locator("a.mod-time").first()).toBeVisible();

    expect(Date.now() - debut).toBeLessThan(5 * 60_000);
    expect(erreursConsole).toEqual([]);
  });

  test("pas 1 et pas 3 : « Plus tard » laisse passer ; le premier pas garde ses valeurs au retour ; l'heure retirée change le résumé", async ({ page }) => {
    const slug = await ouvrirUneCave(page, `Cave Plus Tard ${MARQUE}`);
    await puce(page, "Allemand").click();
    await puce(page, "Mer").click();
    await page.getByLabel("Adresse de la cave").fill("Rue du Caveau 3, Fully");
    // Un numéro incomplet est refusé dans le champ, et le reste de la saisie est gardé.
    await page.getByLabel("Téléphone de la cave").fill("027 55");
    await continuer(page);
    await expect(page.getByText("Écris un seul numéro complet, par exemple 027 555 01 20.")).toBeVisible();
    await expect(page.getByLabel("Adresse de la cave")).toHaveValue("Rue du Caveau 3, Fully");
    await expect(page.getByRole("checkbox", { name: "Mercredi" })).toBeChecked();
    await page.getByLabel("Téléphone de la cave").fill("027 555 01 20");
    await continuer(page);
    // Attendre la fin de l'enregistrement avant de revenir : sinon le retour coupe l'action en cours.
    await expect(page.getByText("Premiers pas : 2 sur 4")).toBeVisible();
    await page.goto(`/premiers-pas/${slug}/cave`);
    await expect(page.getByRole("checkbox", { name: "Allemand" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Mercredi" })).toBeChecked();
    await expect(page.getByLabel("Adresse de la cave")).toHaveValue("Rue du Caveau 3, Fully");
    await expect(page.getByLabel("Téléphone de la cave")).toHaveValue("027 555 01 20");
    await page.getByRole("link", { name: "Plus tard" }).click();
    await expect(page.getByText("Premiers pas : 2 sur 4")).toBeVisible();
    await page.getByRole("button", { name: /Dégustation de 5 vins/ }).click();
    await continuer(page);
    await expect(page.getByText("Premiers pas : 3 sur 4")).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Mercredi" })).toBeChecked();
    await page.getByRole("button", { name: "Retirer 10:00" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Le premier rendez-vous finit" })).toContainText("Le mercredi à 16 h.");
    await ajouterHeure(page, "18:30");
    await expect(page.getByRole("status").filter({ hasText: "Le premier rendez-vous finit" })).toContainText("Le mercredi à 16 h et à 18 h 30.");
    await page.getByRole("link", { name: "Plus tard" }).click();
    await expect(page.getByText("Premiers pas : 4 sur 4")).toBeVisible();
    // Plus tard : rien n'a été écrit, Aujourd'hui demande les horaires.
    await page.goto(`/cave/${slug}/aujourdhui`);
    await expect(page.getByRole("heading", { name: "Ajoute tes horaires" })).toBeVisible();
    await page.getByRole("link", { name: "Ajouter mes horaires" }).click();
    await expect(page).toHaveURL(new RegExp(`/premiers-pas/${slug}/horaires`));
  });

  test("le modèle « sur demande » saute les horaires : de l'offre au lien", async ({ page }) => {
    const slug = await ouvrirUneCave(page, `Cave Sur Demande ${MARQUE}`);
    await continuer(page);
    await page.getByRole("button", { name: /Apéro au carnotzet/ }).click();
    await expect(page.getByLabel("Prix par personne")).toHaveValue("45");
    await continuer(page);
    await expect(page.getByText("Premiers pas : 4 sur 4")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/premiers-pas/${slug}/lien`));
    await page.goto(`/premiers-pas/${slug}/horaires`);
    await expect(page).toHaveURL(new RegExp(`/premiers-pas/${slug}/lien`));
  });

  test("un pas inconnu est introuvable ; sans session, on est renvoyé vers la connexion", async ({ page }) => {
    await page.goto("/premiers-pas/trois-murets/inconnu");
    await expect(page.getByText("Page introuvable")).toBeVisible();
    await page.goto("/premiers-pas/trois-murets/offre");
    await expect(page).toHaveURL(/\/connexion/);
  });
});

test.describe("premiers pas : droits", () => {
  test.use({ storageState: { cookies: [], origins: [] }, extraHTTPHeaders: { "x-forwarded-for": IP } });

  test("un membre « accueil » n'ouvre pas les premiers pas de sa cave", async ({ page }) => {
    await seConnecter(page, "lea@trois-murets.example");
    await page.goto("/premiers-pas/trois-murets/offre");
    await expect(page).toHaveURL(/\/cave\/trois-murets\/aujourdhui\?refus=role/);
    await expect(page.getByLabel("Titre")).toHaveCount(0);
  });
});
