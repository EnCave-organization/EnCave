// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base, type Transaction } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal, offres } from "./schema";
import { enregistrerPas1 } from "./premiers-pas";
import { creerOffre, enregistrerOffre, lireOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterPhotoCave, enregistrerPresentation, photoEnPremier, proposerHistoire, retirerPhotoCave } from "./page-cave";
import { empreintePresentation, ReglagePerime, type SaisiePresentation } from "@/domaine/caves/empreinte";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { PhotoRefusee, type Stockage } from "@/domaine/offres/photos";
import { TraductionImpossible, type Traducteur } from "@/domaine/offres/traduction";
import { saisieDepuisPremiereOffre } from "@/domaine/inscription/premiers-pas";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { PresentationRefusee } from "@/domaine/page-cave/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: slug, adresse: "Fully", langues: ["fr", "de"] }), b);
  return (await trouverCave(slug, b))!;
}

/** Attend que l'autre transaction soit arrêtée par un verrou de celle-ci. */
const enAttenteDeVerrou = (tx: Transaction) =>
  vi.waitFor(async () => {
    const r = await tx.execute(sql`select 1 from pg_locks where not granted and pid in (select pid from pg_stat_activity where datname = current_database())`);
    expect(r.rows).toHaveLength(1);
  }, 5_000);

/** Un faux stockage : garde les adresses déposées et supprimées. */
function fauxStockage() {
  const deposees: string[] = [];
  const supprimees: string[] = [];
  const s: Stockage = {
    async deposer(chemin) {
      const url = `https://blob.example/${chemin}-${deposees.length}`;
      deposees.push(url);
      return url;
    },
    async supprimer(url) {
      supprimees.push(url);
    },
  };
  return { s, deposees, supprimees };
}

const photo = () => new Blob([new Uint8Array(1000)], { type: "image/jpeg" });

const saisie: SaisiePresentation = {
  joursOuverture: [4, 5, 6],
  langues: ["fr", "de"],
  histoire: { fr: "Depuis 1890.", de: "Seit 1890.", en: "  " },
  cepages: ["Petite Arvine", "Cornalin"],
  gare: " Fully ",
  gareMinutes: 10,
  parkingPlaces: 6,
  accueilCars: true,
  liens: ["https://instagram.com/a"],
  siteWeb: "https://a.ch/",
};

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("page-a");
  caveB = await nouvelleCave("page-b");
});
afterAll(() => fermer());

describe("enregistrerPresentation (D-116)", () => {
  it("écrit la page de la cave, sans les langues vides, et le note au journal", async () => {
    await enregistrerPresentation(caveA.id, saisie, b);
    const c = (await trouverCave("page-a", b))!;
    expect(c.histoire).toEqual({ fr: "Depuis 1890.", de: "Seit 1890." });
    expect(c.cepages).toEqual(["Petite Arvine", "Cornalin"]);
    expect([c.gare, c.gareMinutes, c.parkingPlaces, c.accueilCars]).toEqual(["Fully", 10, 6, true]);
    expect([c.liens, c.siteWeb]).toEqual([["https://instagram.com/a"], "https://a.ch/"]);
    const notes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.action, "page_cave")), b);
    expect(notes).toHaveLength(1);
    expect(notes[0].details).toMatchObject({ jours: [4, 5, 6] });
  });
  it("sans gare, pas de minutes à pied", async () => {
    await enregistrerPresentation(caveA.id, { ...saisie, gare: "" }, b);
    expect((await trouverCave("page-a", b))!.gareMinutes).toBeNull();
  });
  it("refuse un nom de gare trop long", async () => {
    await expect(enregistrerPresentation(caveA.id, { ...saisie, gare: "x".repeat(61) }, b)).rejects.toThrow(PresentationRefusee);
  });
  it("deux onglets : l'ancien n'écrase rien, langues des offres comprises ; le même onglet enregistre deux fois de suite", async () => {
    const c = await nouvelleCave("page-onglets");
    const affichee = empreintePresentation(c);
    const apres = await enregistrerPresentation(c.id, saisie, b, affichee);
    expect(empreintePresentation((await trouverCave("page-onglets", b))!)).toBe(apres);
    await expect(enregistrerPresentation(c.id, { ...saisie, cepages: ["Gamay"], langues: ["fr"] }, b, affichee)).rejects.toThrow(ReglagePerime);
    expect(await trouverCave("page-onglets", b)).toMatchObject({ cepages: saisie.cepages, langues: saisie.langues, joursOuverture: [4, 5, 6] });
    await enregistrerPresentation(c.id, { ...saisie, cepages: ["Gamay"] }, b, apres);
    expect((await trouverCave("page-onglets", b))!.cepages).toEqual(["Gamay"]);
  });
  it("n'attend pas une écriture en cours qui tient la cave par sa clé étrangère : sinon, attente croisée sur les offres", async () => {
    const c = await nouvelleCave("page-verrou");
    await avecCave(
      c.id,
      async (tx) => {
        await tx.insert(journal).values({ caveId: c.id, objet: "cave", objetId: c.id, action: "essai" });
        const issue = await Promise.race([enregistrerPresentation(c.id, saisie, b, empreintePresentation(c)).then(() => "écrit"), new Promise((r) => setTimeout(r, 3_000, "bloqué"))]);
        expect(issue).toBe("écrit");
      },
      b,
    );
  });
  it("une photo ajoutée entre-temps ne bloque pas le formulaire", async () => {
    const c = await nouvelleCave("page-photo-onglet");
    await ajouterPhotoCave(c.id, photo(), fauxStockage().s, b);
    await expect(enregistrerPresentation(c.id, saisie, b, empreintePresentation(c))).resolves.toBeTruthy();
  });
  it("cloisonnement : écrire pour la cave A ne touche jamais la cave B", async () => {
    const c = (await trouverCave("page-b", b))!;
    expect([c.histoire, c.cepages, c.photos]).toEqual([{}, [], []]);
  });
});

describe("Pilote — les langues de l'accueil", () => {
  /** Une offre publiée en français seulement, avec un texte allemand déjà écrit. */
  async function offreAvecAllemand(cave: Cave, etat: "relu" | "a_relire") {
    const enFrancais = { ...cave, langues: ["fr" as const] };
    const r = saisieDepuisPremiereOffre({ titre: "Dégustation", prix: "25", duree: "60", places: "8" }, nouvelleOffre(enFrancais));
    if (!r.ok) throw new Error("saisie refusée");
    const id = await creerOffre(enFrancais, r.saisie, b);
    await publierOffre(enFrancais, id, [], b);
    await enregistrerOffre(enFrancais, id, { ...r.saisie, traductions: [{ langue: "de", titre: "Degustation", description: "", lieu: "", etat }] }, b);
    return async () => (await lireOffre(cave.id, id, b))!.languesPubliees;
  }

  it("la cave ajoute l'allemand : une offre publiée au texte relu s'y affiche, un texte à relire non, la cave B ne bouge pas", async () => {
    const a = await nouvelleCave("langues-a");
    const autre = await nouvelleCave("langues-b");
    const [relue, aRelire, chezB] = [await offreAvecAllemand(a, "relu"), await offreAvecAllemand(a, "a_relire"), await offreAvecAllemand(autre, "relu")];
    await enregistrerPresentation(a.id, { ...saisie, langues: ["fr"] }, b);
    expect((await trouverCave("langues-a", b))!.langues).toEqual(["fr"]);
    expect(await relue()).toEqual(["fr"]);
    await enregistrerPresentation(a.id, { ...saisie, langues: ["fr", "de"] }, b);
    expect((await trouverCave("langues-a", b))!.langues).toEqual(["fr", "de"]);
    expect([await relue(), await aRelire(), await chezB()]).toEqual([["fr", "de"], ["fr"], ["fr"]]);
    const notes = await avecCave(a.id, (tx) => tx.select().from(journal).where(eq(journal.action, "langue_publiee")), b);
    expect(notes.map((n) => n.details)).toEqual([{ langues: ["de"] }]);
  });
  it("sans le français : refusé, rien n'est écrit", async () => {
    await expect(enregistrerPresentation(caveB.id, { ...saisie, langues: ["de"] }, b)).rejects.toThrow(PresentationRefusee);
    expect(await trouverCave("page-b", b)).toMatchObject({ langues: ["fr", "de"], cepages: [] });
  });

  it.each(["page de la cave", "premiers pas"])("une réservation en cours sur l'offre ne se bloque pas avec l'enregistrement (D-126) : %s", async (ecran) => {
    const slug = ecran === "premiers pas" ? "verrous-pas" : "verrous-page";
    const a = await nouvelleCave(slug);
    const lire = await offreAvecAllemand(a, "relu");
    await avecCave(a.id, (tx) => tx.update(caves).set({ langues: ["fr"] }).where(eq(caves.id, a.id)), b);
    let ecriture: Promise<unknown> | undefined;
    // Le même ordre que la réservation : l'offre, puis la cave.
    await avecCave(
      a.id,
      async (tx) => {
        await tx.select().from(offres).where(eq(offres.caveId, a.id)).for("update");
        ecriture = ecran === "premiers pas" ? enregistrerPas1(a.id, { langues: ["fr", "de"], jours: [1], adresse: "" }, b) : enregistrerPresentation(a.id, { ...saisie, langues: ["fr", "de"] }, b);
        ecriture.catch(() => undefined);
        await enAttenteDeVerrou(tx);
        await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, a.id)).for("no key update");
      },
      b,
    );
    await ecriture;
    expect(await lire()).toEqual(["fr", "de"]);
  });

  it("une langue publiée pendant l'enregistrement des réglages reste publiée", async () => {
    const a = await nouvelleCave("langues-ensemble");
    const lire = await offreAvecAllemand(a, "relu");
    let ecriture: Promise<unknown> | undefined;
    await avecCave(
      a.id,
      async (tx) => {
        await tx.update(offres).set({ languesPubliees: ["fr", "en"] }).where(eq(offres.caveId, a.id));
        ecriture = enregistrerPresentation(a.id, { ...saisie, langues: ["fr", "de"] }, b);
        ecriture.catch(() => undefined);
        await enAttenteDeVerrou(tx);
      },
      b,
    );
    await ecriture;
    expect(await lire()).toEqual(["fr", "en", "de"]);
  });
});

describe("photos de la cave", () => {
  it("6 au plus ; la 7e est refusée sans rien déposer", async () => {
    const { s, deposees } = fauxStockage();
    for (let i = 0; i < 6; i++) await ajouterPhotoCave(caveB.id, photo(), s, b);
    await expect(ajouterPhotoCave(caveB.id, photo(), s, b)).rejects.toThrow(PhotoRefusee);
    expect(deposees).toHaveLength(6);
    expect((await trouverCave("page-b", b))!.photos).toEqual(deposees);
  });
  it("refuse un format qui n'est pas une photo", async () => {
    const { s } = fauxStockage();
    await expect(ajouterPhotoCave(caveA.id, new Blob(["x"], { type: "application/pdf" }), s, b)).rejects.toThrow(PhotoRefusee);
  });
  it("met une photo en premier, en retire une et supprime son fichier ; une position hors liste ne fait rien", async () => {
    const { s, supprimees } = fauxStockage();
    const avant = (await trouverCave("page-b", b))!.photos;
    await photoEnPremier(caveB.id, 2, b);
    const apres = (await trouverCave("page-b", b))!.photos;
    expect(apres[0]).toBe(avant[2]);
    await retirerPhotoCave(caveB.id, 0, s, b);
    expect(supprimees).toEqual([avant[2]]);
    await retirerPhotoCave(caveB.id, 99, s, b);
    expect((await trouverCave("page-b", b))!.photos).toHaveLength(5);
  });
});

describe("proposerHistoire", () => {
  it("traduit depuis le français en gardant le nom de la cave, sans rien écrire", async () => {
    const vu: unknown[] = [];
    const traduire: Traducteur = async (t, vers) => (vu.push([t, vers]), { titre: t.titre, description: `[${vers}] ${t.description}`, lieu: "", options: [] });
    expect(await proposerHistoire("Cave A", " Depuis 1890. ", "de", traduire)).toBe("[de] Depuis 1890.");
    expect(vu).toEqual([[{ titre: "Cave A", description: "Depuis 1890.", lieu: "", options: [] }, "de"]]);
  });
  it("refuse sans français", async () => {
    await expect(proposerHistoire("Cave A", " ", "en", async (t) => t)).rejects.toThrow(TraductionImpossible);
  });
});
