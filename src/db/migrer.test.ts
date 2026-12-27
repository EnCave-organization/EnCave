// @vitest-environment node
/** L'étiquette de la base : un build ne migre jamais la base de l'autre environnement. */
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { creerBaseDeTest } from "./base-de-test";
import { avecCave, sansCave, type Base } from "./client";
import { migrer } from "./migrer";
import { caves } from "./schema";

const MIGRATIONS = "src/db/migrations";
type Entree = { idx: number; version: string; when: number; tag: string; breakpoints: boolean };
const suivi = (): { entries: Entree[] } => JSON.parse(readFileSync(join(MIGRATIONS, "meta/_journal.json"), "utf8"));

let temporaire: string;
let vide: string;
let avecTemoin: string;
const aFermer: (() => Promise<void>)[] = [];

beforeAll(() => {
  temporaire = mkdtempSync(join(tmpdir(), "encave-etiquette-"));
  // Aucune migration : la base Neon neuve.
  vide = join(temporaire, "vide");
  mkdirSync(join(vide, "meta"), { recursive: true });
  writeFileSync(join(vide, "meta/_journal.json"), JSON.stringify({ ...suivi(), entries: [] }));
  // Une migration de plus que le repo : si sa table existe, la base a été migrée.
  avecTemoin = join(temporaire, "temoin");
  cpSync(MIGRATIONS, avecTemoin, { recursive: true });
  const s = suivi();
  s.entries.push({ idx: s.entries.length, version: "7", when: s.entries.at(-1)!.when + 1, tag: "9999_temoin", breakpoints: true });
  writeFileSync(join(avecTemoin, "meta/_journal.json"), JSON.stringify(s));
  writeFileSync(join(avecTemoin, "9999_temoin.sql"), "CREATE TABLE temoin (id integer);");
});

afterAll(async () => {
  for (const fermer of aFermer) await fermer();
  rmSync(temporaire, { recursive: true, force: true });
});

async function nouvelleBase(migrations?: string) {
  const t = await creerBaseDeTest(migrations);
  aFermer.push(t.fermer);
  return t;
}
const existe = async (b: Base, table: string) => (await b.execute(sql`select to_regclass(${`public.${table}`}) is not null as oui`)).rows[0].oui;
const etiquette = async (b: Base) => (await b.execute(sql`select nom from environnement`)).rows.map((r) => r.nom);
async function ajouterCave(b: Base) {
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug: "une-cave", nom: "Une cave", adresse: "Fully" }), b);
}

describe("l'étiquette de la base", () => {
  it("base vide + production : migrée et étiquetée ; rejouer est sans effet ; dev y est refusé", async () => {
    const { b, url } = await nouvelleBase(vide);
    expect(await existe(b, "caves")).toBe(false);
    await migrer(url, MIGRATIONS, "production");
    expect(await existe(b, "caves")).toBe(true);
    expect(await etiquette(b)).toEqual(["production"]);
    await ajouterCave(b);
    await migrer(url, MIGRATIONS, "production");
    expect(await etiquette(b)).toEqual(["production"]);
    await expect(migrer(url, avecTemoin, "dev")).rejects.toThrow(/« production »/);
    expect(await existe(b, "temoin")).toBe(false);
  });

  it("base étiquetée dev + production : refus, sans avoir migré", async () => {
    const { b, url } = await nouvelleBase(vide);
    await migrer(url, MIGRATIONS, "dev");
    await expect(migrer(url, avecTemoin, "production")).rejects.toThrow(/« dev »/);
    expect(await existe(b, "temoin")).toBe(false);
    expect(await etiquette(b)).toEqual(["dev"]);
  });

  it("base sans étiquette qui a des caves : production refusée sans avoir migré, dev acceptée", async () => {
    const { b, url } = await nouvelleBase();
    await ajouterCave(b);
    await expect(migrer(url, avecTemoin, "production")).rejects.toThrow(/des caves/);
    expect(await existe(b, "temoin")).toBe(false);
    expect(await etiquette(b)).toEqual([]);
    await migrer(url, avecTemoin, "dev");
    expect(await existe(b, "temoin")).toBe(true);
    expect(await etiquette(b)).toEqual(["dev"]);
  });

  it("base sans étiquette, sans ENCAVE_ENV : comme avant, migrée, aucune étiquette posée", async () => {
    const { b, url } = await nouvelleBase();
    await ajouterCave(b);
    await migrer(url, avecTemoin);
    expect(await existe(b, "temoin")).toBe(true);
    expect(await etiquette(b)).toEqual([]);
  });

  it.each(["production", "dev"] as const)("base étiquetée %s, sans ENCAVE_ENV : refus, sans avoir migré", async (nom) => {
    const { b, url } = await nouvelleBase(vide);
    await migrer(url, MIGRATIONS, nom);
    await expect(migrer(url, avecTemoin)).rejects.toThrow(/ENCAVE_ENV n'est pas posée/);
    expect(await existe(b, "temoin")).toBe(false);
  });

  it("une seule étiquette possible, et l'application ne la lit pas", async () => {
    const { b, url } = await nouvelleBase(vide);
    await migrer(url, MIGRATIONS, "dev");
    await expect(b.execute(sql`insert into environnement (nom) values ('production')`)).rejects.toThrow();
    await expect(b.execute(sql`insert into environnement (unique_ligne, nom) values (false, 'production')`)).rejects.toThrow();
    await expect(b.execute(sql`update environnement set nom = 'autre'`)).rejects.toThrow();
    await expect(sansCave((tx) => tx.execute(sql`select * from environnement`), b)).rejects.toMatchObject({ cause: { code: "42501" } });
  });
});

describe("la commande du build", () => {
  const lancer = (env: Record<string, string>) => {
    try {
      const sortie = execFileSync("node_modules/.bin/tsx", ["src/db/migrer.ts"], { env: { PATH: process.env.PATH!, NODE_ENV: "test", ...env }, encoding: "utf8", stdio: "pipe" });
      return { code: 0, sortie };
    } catch (e) {
      const x = e as { status: number; stdout: string; stderr: string };
      return { code: x.status, sortie: x.stdout + x.stderr };
    }
  };

  it("mauvais réglages : code 1, un message clair, la base n'est pas touchée", async () => {
    const { b, url } = await nouvelleBase(vide);
    const r = lancer({ ENCAVE_ENV: "production", ENCAVE_DEMO: "oui", DATABASE_URL: url });
    expect(r.code).toBe(1);
    expect(r.sortie).toContain("ENCAVE_DEMO");
    expect(await existe(b, "caves")).toBe(false);
  });

  it("mauvaise base : code 1 et un message clair", async () => {
    const { url } = await nouvelleBase(vide);
    expect(lancer({ ENCAVE_ENV: "production", DATABASE_URL: url }).code).toBe(0);
    const r = lancer({ ENCAVE_ENV: "dev", DATABASE_URL: url });
    expect(r.code).toBe(1);
    expect(r.sortie).toContain("Cette base est étiquetée « production »");
    expect(r.sortie).not.toContain(url);
  });

  it("sans base : rien à faire, sauf si un environnement est déclaré", () => {
    expect(lancer({}).code).toBe(0);
    expect(lancer({ ENCAVE_ENV: "dev" }).code).toBe(1);
    expect(lancer({ ENCAVE_ENV: "autre" }).code).toBe(1);
  });
});

it("les dates du journal des migrations montent toujours : Drizzle saute sans rien dire une migration plus ancienne que la dernière appliquée", () => {
  const dates = suivi().entries.map((e) => e.when);
  expect(dates).toEqual([...new Set(dates)].sort((a, b) => a - b));
});
