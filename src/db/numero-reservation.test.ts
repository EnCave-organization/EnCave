// @vitest-environment node
/**
 * Un numéro de réservation propre à chaque cave (plan `numero-reservation-par-cave`, migration 0031).
 * La migration passe pendant que l'ancien code sert encore : il est rejoué ici en SQL.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { asc, eq, sql } from "drizzle-orm";
import { Client } from "pg";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { PREMIER_NUMERO_RESERVATION as PREMIER } from "@/domaine/reservations/choix";
import { creerBaseDeTest, URL_TEST } from "./base-de-test";
import { avecCave, connecter, sansCave, type Base } from "./client";
import { migrer } from "./migrer";
import { caves, numerosReservation, offres, reservations, visiteurs } from "./schema";

const MIGRATIONS = "src/db/migrations";
const aFermer: (() => unknown)[] = [];
afterAll(async () => {
  for (const f of aFermer) await f();
});

/** Les migrations jusqu'à ce numéro compris : la base d'avant. */
function migrationsJusqua(derniere: number): string {
  const dossier = mkdtempSync(join(tmpdir(), "encave-migrations-"));
  aFermer.push(() => rmSync(dossier, { recursive: true, force: true }));
  cpSync(MIGRATIONS, dossier, { recursive: true });
  const fichier = join(dossier, "meta/_journal.json");
  const suivi = JSON.parse(readFileSync(fichier, "utf8"));
  suivi.entries = suivi.entries.filter((e: { idx: number }) => e.idx <= derniere);
  writeFileSync(fichier, JSON.stringify(suivi));
  return dossier;
}

type Resa = typeof reservations.$inferInsert;
type CaveEssai = { id: string; ligne: (m?: Partial<Resa>) => Resa };

async function nouvelleCave(b: Base, slug: string): Promise<CaveEssai> {
  const id = crypto.randomUUID();
  const offreId = crypto.randomUUID();
  const visiteurId = crypto.randomUUID();
  await avecCave(id, async (tx) => {
    await tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: slug, adresse: "Fully" });
    await tx.insert(offres).values({
      id: offreId, caveId: id, type: "degustation", modePrix: "par_personne", prixCentimes: 2500, personnesMin: 1, personnesMax: 12, languesParlees: ["fr"],
      languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 0, annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande",
    });
    await tx.insert(visiteurs).values({ id: visiteurId, caveId: id, nom: "Anna", langue: "fr" });
  }, b);
  const ligne = (m: Partial<Resa> = {}): Resa => ({
    caveId: id, offreId, visiteurId, date: "2026-12-08", heure: "10:00", adultes: 2, langue: "fr", canal: "telephone", statut: "confirmee", annulationGratuiteHeures: 24, ...m,
  });
  return { id, ligne };
}

const reserver = async (b: Base, c: CaveEssai, m: Partial<Resa> = {}) =>
  (await avecCave(c.id, (tx) => tx.insert(reservations).values(c.ligne(m)).returning({ numero: reservations.numero }), b))[0].numero;

const numeros = async (b: Base, c: CaveEssai) =>
  (await avecCave(c.id, (tx) => tx.select({ n: reservations.numero }).from(reservations).orderBy(asc(reservations.numero)), b)).map((r) => r.n);

/** L'ancien code demandait son numéro au compteur commun. */
const ancienneInsertion = async (b: Base, c: CaveEssai) => {
  const l = c.ligne();
  const { rows } = await avecCave(c.id, (tx) => tx.execute(sql`
    insert into reservations (numero, cave_id, offre_id, visiteur_id, date, heure, adultes, langue, canal, statut, annulation_gratuite_heures)
    values (default, ${l.caveId}, ${l.offreId}, ${l.visiteurId}, ${l.date}, ${l.heure}, 2, 'fr', 'telephone', 'confirmee', 24) returning numero`), b);
  return rows[0].numero as number;
};

const suite = (n: number, de = PREMIER) => Array.from({ length: n }, (_, i) => de + i);

describe("chaque cave compte pour elle", () => {
  let b: Base;
  beforeAll(async () => {
    const t = await creerBaseDeTest();
    b = t.b;
    aFermer.push(t.fermer);
  });

  it("la première réservation d'une cave est la N° 1001, quoi que fasse la voisine", async () => {
    const [a, c] = [await nouvelleCave(b, "seule-a"), await nouvelleCave(b, "seule-b")];
    expect([await reserver(b, a), await reserver(b, a), await reserver(b, a)]).toEqual([1001, 1002, 1003]);
    expect(await reserver(b, c)).toBe(1001);
    expect(await reserver(b, a)).toBe(1004);
  });

  it("un numéro fourni à la main est ignoré, plusieurs lignes d'un coup se suivent", async () => {
    const c = await nouvelleCave(b, "a-la-main");
    expect(await reserver(b, c, { numero: 9001 })).toBe(PREMIER);
    await avecCave(c.id, (tx) => tx.insert(reservations).values([c.ligne(), c.ligne({ numero: 5 }), c.ligne()]), b);
    expect(await numeros(b, c)).toEqual(suite(4));
  });

  it("une saisie qui échoue ne laisse pas de trou", async () => {
    const c = await nouvelleCave(b, "sans-trou");
    await reserver(b, c);
    await expect(avecCave(c.id, async (tx) => {
      await tx.insert(reservations).values(c.ligne());
      throw new Error("panne");
    }, b)).rejects.toThrow("panne");
    expect(await reserver(b, c)).toBe(PREMIER + 1);
  });

  it("vingt réservations en même temps : ni doublon, ni trou", async () => {
    const c = await nouvelleCave(b, "en-meme-temps");
    await Promise.all(suite(20).map((_, i) => (i % 2 ? reserver(b, c) : ancienneInsertion(b, c))));
    expect(await numeros(b, c)).toEqual(suite(20));
  });

  it("une cave n'attend pas la réservation en cours d'une autre", async () => {
    const [a, c] = [await nouvelleCave(b, "lente"), await nouvelleCave(b, "rapide")];
    await avecCave(a.id, async (tx) => {
      await tx.insert(reservations).values(a.ligne());
      expect(await reserver(b, c)).toBe(PREMIER);
    }, b);
  });

  it("le compteur d'une cave ne se lit ni ne se change depuis une autre", async () => {
    const [a, c] = [await nouvelleCave(b, "discrete"), await nouvelleCave(b, "curieuse")];
    await reserver(b, a);
    expect(await sansCave((tx) => tx.select().from(numerosReservation), b)).toEqual([]);
    expect(await avecCave(c.id, (tx) => tx.select().from(numerosReservation), b)).toEqual([]);
    expect(await avecCave(c.id, (tx) => tx.update(numerosReservation).set({ dernier: 1 }).where(eq(numerosReservation.caveId, a.id)).returning(), b)).toEqual([]);
    expect(await avecCave(c.id, (tx) => tx.delete(numerosReservation).where(eq(numerosReservation.caveId, a.id)).returning(), b)).toEqual([]);
    await expect(reserver(b, c, { caveId: a.id })).rejects.toThrow();
    await expect(sansCave((tx) => tx.insert(reservations).values(a.ligne()), b)).rejects.toThrow();
    expect(await reserver(b, a)).toBe(PREMIER + 1);
    const { rows } = await b.execute(sql`select relrowsecurity, relforcerowsecurity from pg_class where relname = 'numeros_reservation'`);
    expect(rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });
});

/** Les tables passent à un compte qui n'est pas superutilisateur, comme chez Neon : la sécurité des lignes, forcée, s'impose à lui. */
async function commeProprietaire(b: Base, url: string): Promise<string> {
  const role = `proprietaire_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const u = new URL(url);
  const executer = (requete: string) => b.execute(sql.raw(requete));
  await executer(`create role ${role} login password 'essai' nosuperuser nobypassrls`);
  await executer(`grant encave_app to ${role} with inherit false, set true`);
  await executer(`grant create on database ${u.pathname.slice(1)} to ${role}`);
  await executer(`grant create, usage on schema public to ${role}`);
  await executer(`alter schema drizzle owner to ${role}`);
  const { rows } = await b.execute(sql`select format('%I.%I', schemaname, tablename) as t from pg_tables where schemaname in ('public', 'drizzle')`);
  for (const { t } of rows) await executer(`alter table ${t} owner to ${role}`);
  // Ses types aussi : une migration peut ajouter un choix à une liste (0032).
  const { rows: types } = await b.execute(sql`select format('%I.%I', n.nspname, t.typname) as t from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typtype = 'e' and n.nspname = 'public'`);
  for (const { t } of types) await executer(`alter type ${t} owner to ${role}`);
  // Le rôle vaut pour tout le serveur : retiré une fois la base supprimée.
  aFermer.push(async () => {
    const admin = new Client({ connectionString: URL_TEST });
    await admin.connect();
    await admin.query(`drop role ${role}`);
    await admin.end();
  });
  u.username = role;
  u.password = "essai";
  return u.toString();
}

describe.each(["superutilisateur", "propriétaire soumis à la sécurité des lignes"])("la migration 0031 (%s)", (compte) => {
  let b: Base;
  let a: CaveEssai;
  let c: CaveEssai;
  let vide: CaveEssai;

  beforeAll(async () => {
    const t = await creerBaseDeTest(migrationsJusqua(30));
    b = t.b;
    aFermer.push(t.fermer);
    [a, c, vide] = [await nouvelleCave(b, "avant-a"), await nouvelleCave(b, "avant-b"), await nouvelleCave(b, "avant-vide")];
    // 1001 à 1005, mêlées comme aujourd'hui.
    for (const x of [a, c, c, a, a]) await ancienneInsertion(b, x);
    await migrer(compte === "superutilisateur" ? t.url : await commeProprietaire(b, t.url));
  });

  it("aucun numéro donné ne change, et chaque cave continue après son plus grand", async () => {
    expect([await numeros(b, a), await numeros(b, c)]).toEqual([[1001, 1004, 1005], [1002, 1003]]);
    expect([await reserver(b, a), await reserver(b, c), await reserver(b, vide)]).toEqual([1006, 1004, 1001]);
  });

  it("l'ancien code et le nouveau écrivent en même temps, sans doublon", async () => {
    const avant = await numeros(b, a);
    await Promise.all(suite(20).map((_, i) => (i % 2 ? reserver(b, a) : ancienneInsertion(b, a))));
    expect(await numeros(b, a)).toEqual([...avant, ...suite(20, avant.at(-1)! + 1)]);
  });

  it("l'ancien compteur commun reste au-dessus de tous les numéros : le retour en arrière est possible", async () => {
    const { rows } = await b.execute(sql`select (select last_value from reservations_numero_seq)::int as commun, max(numero) as plus_grand from reservations`);
    expect(rows[0].commun).toBeGreaterThanOrEqual(rows[0].plus_grand as number);
  });
});

it("le compte propriétaire des tables ne lit aucun compteur hors d'une cave, et numérote quand même", async () => {
  const t = await creerBaseDeTest();
  aFermer.push(t.fermer);
  const c = await nouvelleCave(t.b, "propriete");
  await reserver(t.b, c);
  const p = connecter(await commeProprietaire(t.b, t.url));
  try {
    expect(await p.select().from(numerosReservation)).toEqual([]);
    expect(await reserver(p, c)).toBe(PREMIER + 1);
  } finally {
    await p.$client.end();
  }
});
