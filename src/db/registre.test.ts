// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { count, eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, registreCaves } from "./schema";
import { fichePourCreation, chercherDansRegistre, importerRegistre, RechercheRefusee } from "./registre";
import { RESULTATS_RECHERCHE_MAX } from "@/domaine/inscription/choix";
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

it("création pilote : retrouve la fiche par slug ou par nom sans tenir compte des accents", async () => {
  const fiche = FICHES.find((f) => f.slug === "adrian-diego-mathier")!;
  await avecCave(crypto.randomUUID(), async (tx) => {
    expect(await fichePourCreation(tx, fiche.slug, "Nom abrégé")).toBe(fiche.slug);
    expect(await fichePourCreation(tx, "adresse-personnalisee", fiche.nom.toUpperCase())).toBe(fiche.slug);
    expect(await fichePourCreation(tx, "absente", "Cave absente du registre")).toBeNull();
  }, b);
});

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
  it("« mathier » rend des fiches Mathier, une page au plus", async () => {
    const { fiches } = await chercherDansRegistre("mathier", b);
    expect(fiches.length).toBeGreaterThan(0);
    expect(fiches.length).toBeLessThanOrEqual(RESULTATS_RECHERCHE_MAX);
    for (const f of fiches) expect(f.nom.toLowerCase()).toContain("mathier");
  });

  it("« Voir plus » : la page suivante continue sans doublon, et le dernier résultat dit qu'il n'y a plus rien", async () => {
    const lignes = Array.from({ length: 11 }, (_, i) => `p${i},Cave Pagin ${String(i).padStart(2, "0")},Sion,,FR`).join("\n");
    await importerRegistre(`slug,nom,commune,site,langues\n${lignes}\n`, b);
    const p1 = await chercherDansRegistre("pagin", b);
    expect(p1.fiches).toHaveLength(RESULTATS_RECHERCHE_MAX);
    expect(p1.reste).toBe(true);
    const p2 = await chercherDansRegistre("pagin", b, p1.fiches.length);
    expect(p2.fiches).toHaveLength(11 - RESULTATS_RECHERCHE_MAX);
    expect(p2.reste).toBe(false);
    const slugs = [...p1.fiches, ...p2.fiches].map((f) => f.slug);
    expect(new Set(slugs).size).toBe(11);
  });

  it("avec ou sans accents, ou majuscules : mêmes résultats", async () => {
    const a = await chercherDansRegistre("Sierre", b);
    const c = await chercherDansRegistre("SIERRE", b);
    expect(a.fiches.map((f) => f.slug)).toEqual(c.fiches.map((f) => f.slug));
    const e1 = await chercherDansRegistre("Étoile", b);
    const e2 = await chercherDansRegistre("etoile", b);
    expect(e1.fiches.map((f) => f.slug)).toEqual(e2.fiches.map((f) => f.slug));
  });

  it("tous les mots doivent être présents : nom et commune ensemble", async () => {
    const { fiches } = await chercherDansRegistre("mathier salquenen", b);
    expect(fiches.length).toBeGreaterThan(0);
    for (const f of fiches) expect(f.commune).toBe("Salquenen");
  });

  it("le nom qui commence par le premier mot passe d'abord, puis l'ordre alphabétique", async () => {
    await importerRegistre("slug,nom,commune,site,langues\nb1,Zeta Vins,Sion,,FR\nb2,Cave Zeta,Sion,,FR\nb3,Zeta Ancienne,Sion,,FR\n", b);
    const r = (await chercherDansRegistre("zeta", b)).fiches;
    expect(r.map((f) => f.nom)).toEqual(["Zeta Ancienne", "Zeta Vins", "Cave Zeta"]);
  });

  it("« a » est refusé, comme 61 caractères", async () => {
    await expect(chercherDansRegistre("a", b)).rejects.toBeInstanceOf(RechercheRefusee);
    await expect(chercherDansRegistre("x".repeat(61), b)).rejects.toBeInstanceOf(RechercheRefusee);
  });

  it("une fiche déjà ouverte est rendue « déjà sur EnCave », les autres non", async () => {
    const id = crypto.randomUUID();
    await avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "prise", nom: "Prise", adresse: "x", registreSlug: "b1", ...REGLAGES_DEPART_CAVE }), b);
    const r = (await chercherDansRegistre("zeta", b)).fiches;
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
