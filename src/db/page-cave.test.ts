// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal } from "./schema";
import { trouverCave, type Cave } from "./offres";
import { ajouterPhotoCave, enregistrerPresentation, photoEnPremier, proposerHistoire, retirerPhotoCave, type SaisiePresentation } from "./page-cave";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { PhotoRefusee, type Stockage } from "@/domaine/offres/photos";
import { TraductionImpossible, type Traducteur } from "@/domaine/offres/traduction";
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
  });
  it("sans gare, pas de minutes à pied", async () => {
    await enregistrerPresentation(caveA.id, { ...saisie, gare: "" }, b);
    expect((await trouverCave("page-a", b))!.gareMinutes).toBeNull();
  });
  it("refuse un nom de gare trop long", async () => {
    await expect(enregistrerPresentation(caveA.id, { ...saisie, gare: "x".repeat(61) }, b)).rejects.toThrow(PresentationRefusee);
  });
  it("cloisonnement : écrire pour la cave A ne touche jamais la cave B", async () => {
    const c = (await trouverCave("page-b", b))!;
    expect([c.histoire, c.cepages, c.photos]).toEqual([{}, [], []]);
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
