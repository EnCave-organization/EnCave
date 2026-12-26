// @vitest-environment node
/**
 * Le jeton du flux d'agenda dans sa table cloisonnée (plan `corrections-pilote`, PR 8).
 * La migration passe pendant que l'ancien code sert encore : ces tests jouent les deux codes sur la même base.
 * L'ancien code lit et écrit `caves.flux_jeton` ; il est rejoué ici en SQL.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { fluxReservations, jetonFlux, regenererJetonFlux } from "./agendas";
import { creerBaseDeTest } from "./base-de-test";
import { avecCave, sansCave, type Base } from "./client";
import { migrer } from "./migrer";
import { trouverCave } from "./offres";
import { caves, fluxJetons } from "./schema";

const MIGRATIONS = "src/db/migrations";
const MAINT = new Date("2026-12-01T08:00:00Z");
const temporaires: string[] = [];

/** Les migrations jusqu'à ce numéro compris : la base d'avant, ou celle de cette étape. */
function migrationsJusqua(numero: number): string {
  const dossier = mkdtempSync(join(tmpdir(), "encave-migrations-"));
  temporaires.push(dossier);
  cpSync(MIGRATIONS, dossier, { recursive: true });
  const fichier = join(dossier, "meta/_journal.json");
  const suivi = JSON.parse(readFileSync(fichier, "utf8"));
  suivi.entries = suivi.entries.filter((e: { idx: number }) => e.idx <= numero);
  writeFileSync(fichier, JSON.stringify(suivi));
  return dossier;
}

let b: Base;
let url: string;
let fermer: () => Promise<void>;
/** Créée avant la migration, avec son jeton d'alors. */
let ancienne: string;
let jetonDAvant: string;

/** Créer une cave : même requête dans l'ancien et le nouveau code (la colonne n'y est jamais nommée). */
async function nouvelleCave(slug: string): Promise<string> {
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: slug, adresse: "Fully" }), b);
  return id;
}

/** `jetonFlux` de l'ancien code. */
const ancienJetonFlux = (id: string) =>
  avecCave(id, async (tx) => (await tx.execute(sql`select flux_jeton from caves where id = ${id}`)).rows[0].flux_jeton as string, b);

/** `regenererJetonFlux` de l'ancien code. */
const ancienneRegeneration = (id: string) =>
  avecCave(
    id,
    async (tx) =>
      (await tx.execute(sql`update caves set flux_jeton = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') where id = ${id} returning flux_jeton`))
        .rows[0].flux_jeton as string,
    b,
  );

const ouvre = async (slug: string, jeton: string) => (await fluxReservations(slug, jeton, MAINT, b)) !== null;

beforeAll(async () => {
  ({ b, url, fermer } = await creerBaseDeTest(migrationsJusqua(24)));
  // Le schéma d'aujourd'hui nomme cette colonne de la migration 0028, que cette base plus ancienne n'a pas encore.
  await b.execute(sql`alter table caves add column bilan_du_mois boolean not null default true`);
  ancienne = await nouvelleCave("ancienne");
  jetonDAvant = await ancienJetonFlux(ancienne);
  await migrer(url, migrationsJusqua(25));
});
afterAll(async () => {
  await fermer?.();
  for (const d of temporaires) rmSync(d, { recursive: true, force: true });
});

describe("la migration, pendant que l'ancien code sert encore", () => {
  it("même jeton après la migration : les abonnements d'agenda tiennent", async () => {
    expect(await jetonFlux(ancienne, b)).toBe(jetonDAvant);
    expect(await ouvre("ancienne", jetonDAvant)).toBe(true);
  });

  it("l'ancien code passe encore : il lit le même jeton", async () => {
    expect(await ancienJetonFlux(ancienne)).toBe(jetonDAvant);
  });

  it("une cave créée pendant la bascule garde le lien que l'ancien code lui a montré", async () => {
    const id = await nouvelleCave("bascule");
    const montre = await ancienJetonFlux(id);
    expect(montre).toMatch(/^[0-9a-f]{64}$/);
    expect(await jetonFlux(id, b)).toBe(montre);
    expect(await ouvre("bascule", montre)).toBe(true);
  });

  it("un jeton refait par l'ancien code ferme l'ancien lien dans le nouveau", async () => {
    const id = await nouvelleCave("refait-ancien");
    const avant = await jetonFlux(id, b);
    const apres = await ancienneRegeneration(id);
    expect(await ouvre("refait-ancien", avant)).toBe(false);
    expect(await ouvre("refait-ancien", apres)).toBe(true);
  });

  it("un jeton refait par le nouveau code ferme aussi l'ancien lien dans l'ancien (retour en arrière compris)", async () => {
    const id = await nouvelleCave("refait-nouveau");
    const avant = await jetonFlux(id, b);
    const apres = await regenererJetonFlux(id, b);
    expect(apres).not.toBe(avant);
    expect(await ouvre("refait-nouveau", avant)).toBe(false);
    expect(await ouvre("refait-nouveau", apres)).toBe(true);
    expect(await ancienJetonFlux(id)).toBe(apres);
  });
});

describe("le cloisonnement", () => {
  it("sans cave déclarée, aucun jeton ; avec une cave, seulement le sien", async () => {
    expect(await sansCave((tx) => tx.select().from(fluxJetons), b)).toEqual([]);
    const lus = await avecCave(ancienne, (tx) => tx.select().from(fluxJetons), b);
    expect(lus.map((l) => l.caveId)).toEqual([ancienne]);
  });

  it("une cave ne change, n'ajoute ni ne supprime le jeton d'une autre", async () => {
    const autre = await nouvelleCave("intruse");
    const vole = "0".repeat(64);
    expect(await avecCave(autre, (tx) => tx.update(fluxJetons).set({ jeton: vole }).where(eq(fluxJetons.caveId, ancienne)).returning(), b)).toEqual([]);
    expect(await avecCave(autre, (tx) => tx.delete(fluxJetons).where(eq(fluxJetons.caveId, ancienne)).returning(), b)).toEqual([]);
    await expect(avecCave(autre, (tx) => tx.insert(fluxJetons).values({ caveId: ancienne, jeton: vole }), b)).rejects.toThrow();
    expect(await jetonFlux(ancienne, b)).toBe(jetonDAvant);
  });

  it("la sécurité des lignes est activée et forcée", async () => {
    const { rows } = await b.execute(sql`select relrowsecurity, relforcerowsecurity from pg_class where relname = 'flux_jetons'`);
    expect(rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });

  it("la cave lue par l'application ne porte plus le jeton", async () => {
    expect(JSON.stringify(await trouverCave("ancienne", b))).not.toContain(jetonDAvant);
  });
});

// En dernier : la migration 0026 retire la colonne pendant que ce code sert.
describe("la colonne retirée", () => {
  const colonnes = async () => (await b.execute(sql`select 1 from information_schema.columns where table_name = 'caves' and column_name = 'flux_jeton'`)).rows.length;

  it("un jeton qui manque dans la table : tout s'annule, la colonne et les déclencheurs restent", async () => {
    const id = await nouvelleCave("manque");
    await avecCave(id, (tx) => tx.delete(fluxJetons).where(eq(fluxJetons.caveId, id)), b);
    await expect(migrer(url, migrationsJusqua(26))).rejects.toMatchObject({ cause: { message: expect.stringContaining("la colonne caves.flux_jeton reste") } });
    expect(await colonnes()).toBe(1);
    const { rows } = await b.execute(sql`select relforcerowsecurity from pg_class where relname = 'flux_jetons'`);
    expect(rows).toEqual([{ relforcerowsecurity: true }]);
    // Les déclencheurs tiennent encore : refaire le lien remet la ligne.
    const refait = await ancienneRegeneration(id);
    expect(await jetonFlux(id, b)).toBe(refait);
  });

  it("tous les jetons sont là : la colonne part, chaque lien d'agenda tient, le cloisonnement aussi", async () => {
    await migrer(url, migrationsJusqua(26));
    expect(await colonnes()).toBe(0);
    expect((await b.execute(sql`select proname from pg_proc where proname like 'flux_jeton_vers_%'`)).rows).toEqual([]);
    expect(await jetonFlux(ancienne, b)).toBe(jetonDAvant);
    expect(await ouvre("ancienne", jetonDAvant)).toBe(true);
    expect(await sansCave((tx) => tx.select().from(fluxJetons), b)).toEqual([]);
    expect((await b.execute(sql`select relrowsecurity, relforcerowsecurity from pg_class where relname = 'flux_jetons'`)).rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });

  it("une cave neuve reçoit son jeton au premier appel, le même pour deux appels simultanés", async () => {
    const id = await nouvelleCave("neuve");
    expect(await ouvre("neuve", "0".repeat(64))).toBe(false);
    const [un, deux] = await Promise.all([jetonFlux(id, b), jetonFlux(id, b)]);
    expect(un).toMatch(/^[0-9a-f]{64}$/);
    expect(deux).toBe(un);
    expect(await jetonFlux(id, b)).toBe(un);
    expect(await ouvre("neuve", un)).toBe(true);
  });

  it("le jeton se refait, même s'il n'a jamais été lu", async () => {
    const id = await nouvelleCave("neuve-refaite");
    const premier = await regenererJetonFlux(id, b);
    const second = await regenererJetonFlux(id, b);
    expect(second).not.toBe(premier);
    expect(await ouvre("neuve-refaite", premier)).toBe(false);
    expect(await ouvre("neuve-refaite", second)).toBe(true);
    expect(await jetonFlux(ancienne, b)).toBe(jetonDAvant);
  });
});
