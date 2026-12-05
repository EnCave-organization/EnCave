// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { count, eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, registreCaves } from "./schema";
import { chercherDansRegistre, importerRegistre, RechercheRefusee } from "./registre";
import { enregistrementsCsv } from "@/domaine/inscription/csv";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";

let b: Base;
let fermer: () => Promise<void>;
const CSV = readFileSync("caves/registre.csv", "utf8");
const FICHES = enregistrementsCsv(CSV);

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  await importerRegistre(CSV, b);
});
afterAll(() => fermer());

describe("registre des caves : import", () => {
  it("importer deux fois le CSV laisse une ligne par fiche, sans doublon", async () => {
    await importerRegistre(CSV, b);
    const [{ n }] = await b.select({ n: count() }).from(registreCaves);
    expect(n).toBe(FICHES.length);
    expect(FICHES.length).toBeGreaterThan(300);
  });

  it("une fiche garde son nom, sa commune, son site et ses langues", async () => {
    const [f] = await b.select().from(registreCaves).where(eq(registreCaves.slug, "adrian-diego-mathier"));
    expect(f.nom).toBe("Adrian & Diego Mathier Nouveau Salquenen AG");
    expect(f.commune).toBe("Salquenen");
    expect(f.site).toBe("https://www.mathier-shop.com");
    expect(f.langues).toEqual(["de", "en", "fr"]);
    expect(f.recherche).toBe("adrian diego mathier nouveau salquenen ag salquenen");
  });

  it("une fiche sans site a un site vide, et une modification du CSV met la fiche à jour", async () => {
    const avant = "slug,nom,commune,site,langues\nx,Cave X,Sion,,FR\n";
    await importerRegistre(avant, b);
    expect((await b.select().from(registreCaves).where(eq(registreCaves.slug, "x")))[0].site).toBeNull();
    await importerRegistre("slug,nom,commune,site,langues\nx,Cave X bis,Sion,x.ch,IT / FR\n", b);
    const [f] = await b.select().from(registreCaves).where(eq(registreCaves.slug, "x"));
    expect([f.nom, f.site, f.langues]).toEqual(["Cave X bis", "https://x.ch", ["fr"]]);
  });
});

describe("registre des caves : recherche", () => {
  it("« mathier » rend des fiches Mathier, trois au plus", async () => {
    const r = await chercherDansRegistre("mathier", b);
    expect(r).toHaveLength(3);
    for (const f of r) expect(f.nom.toLowerCase()).toContain("mathier");
  });

  it("avec ou sans accents, ou majuscules : mêmes résultats", async () => {
    const a = await chercherDansRegistre("Sierre", b);
    const c = await chercherDansRegistre("SIERRE", b);
    expect(a.map((f) => f.slug)).toEqual(c.map((f) => f.slug));
    const e1 = await chercherDansRegistre("Étoile", b);
    const e2 = await chercherDansRegistre("etoile", b);
    expect(e1.map((f) => f.slug)).toEqual(e2.map((f) => f.slug));
  });

  it("tous les mots doivent être présents : nom et commune ensemble", async () => {
    const r = await chercherDansRegistre("mathier salquenen", b);
    expect(r.length).toBeGreaterThan(0);
    for (const f of r) expect(f.commune).toBe("Salquenen");
  });

  it("le nom qui commence par le premier mot passe d'abord, puis l'ordre alphabétique", async () => {
    await importerRegistre("slug,nom,commune,site,langues\nb1,Zeta Vins,Sion,,FR\nb2,Cave Zeta,Sion,,FR\nb3,Zeta Ancienne,Sion,,FR\n", b);
    const r = await chercherDansRegistre("zeta", b);
    expect(r.map((f) => f.nom)).toEqual(["Zeta Ancienne", "Zeta Vins", "Cave Zeta"]);
  });

  it("« a » est refusé, comme 61 caractères", async () => {
    await expect(chercherDansRegistre("a", b)).rejects.toBeInstanceOf(RechercheRefusee);
    await expect(chercherDansRegistre("x".repeat(61), b)).rejects.toBeInstanceOf(RechercheRefusee);
  });

  it("une fiche déjà ouverte est rendue « déjà sur EnCave », les autres non", async () => {
    const id = crypto.randomUUID();
    await avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "prise", nom: "Prise", adresse: "x", registreSlug: "b1", ...REGLAGES_DEPART_CAVE }), b);
    const r = await chercherDansRegistre("zeta", b);
    expect(r.find((f) => f.slug === "b1")?.dejaOuverte).toBe(true);
    expect(r.find((f) => f.slug === "b3")?.dejaOuverte).toBe(false);
  });

  it("une fiche d'EnCave ne peut être reprise qu'une fois (index unique)", async () => {
    const id = crypto.randomUUID();
    await expect(
      avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "seconde", nom: "Seconde", adresse: "x", registreSlug: "b1", ...REGLAGES_DEPART_CAVE }), b),
    ).rejects.toThrow();
  });
});
