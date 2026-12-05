/**
 * Accès à la base. Un seul point d'entrée pour les données d'une cave : `avecCave()`.
 * Il ouvre une transaction, déclare la cave et passe sous le rôle `encave_app`,
 * qui ne contourne jamais la sécurité au niveau des lignes (migration 0001).
 */
import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { z } from "zod";
import * as schema from "./schema";

export type Base = NodePgDatabase<typeof schema> & { $client: Pool };
export type Transaction = Parameters<Parameters<Base["transaction"]>[0]>[0];

const globale = globalThis as unknown as { encaveBase?: Base };

/** Crée une connexion vers l'adresse donnée (tests, scripts). */
export function connecter(url: string): Base {
  const pool = new Pool({ connectionString: url, max: 5 });
  return drizzle({ client: pool, schema, casing: "snake_case" });
}

/** La connexion de l'application, créée au premier usage (DATABASE_URL, réglée par Vercel). */
export function base(): Base {
  if (!globale.encaveBase) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL manque : la base n'est pas configurée.");
    globale.encaveBase = connecter(url);
  }
  return globale.encaveBase;
}

/** Utilisé par les tests pour pointer l'application vers leur base. */
export function utiliserBase(b: Base) {
  globale.encaveBase = b;
}

/** Qui agit, pour la cave déclarée (une personne peut être membre de plusieurs caves). */
type FournisseurAuteur = (caveId: string) => Promise<string | null>;
const auteurs = globalThis as unknown as { encaveAuteur?: FournisseurAuteur };

/**
 * Traçabilité (référence, section 9) : l'application déclare ici qui est connecté.
 * `avecCave` le pose dans la transaction ; le journal et les blocages le notent seuls (migration 0010).
 */
export function definirAuteur(f: FournisseurAuteur) {
  auteurs.encaveAuteur = f;
}

async function auteurCourant(caveId: string): Promise<string> {
  try {
    return (await auteurs.encaveAuteur?.(caveId)) ?? "";
  } catch {
    // Hors d'une requête (tâche du soir, scripts, tests) : personne n'est connecté.
    return "";
  }
}

/** Exécute `fn` pour une cave : rien d'une autre cave n'est visible ni modifiable. */
export async function avecCave<T>(caveId: string, fn: (tx: Transaction) => Promise<T>, b: Base = base()): Promise<T> {
  const auteur = await auteurCourant(caveId);
  return b.transaction(async (tx) => {
    // Un seul aller-retour : déclarer la cave, la personne, et prendre le rôle applicatif (équivaut à SET LOCAL ROLE).
    await tx.execute(
      sql`select set_config('app.cave_id', ${caveId}, true), set_config('app.auteur', ${auteur}, true), set_config('role', 'encave_app', true)`,
    );
    return fn(tx);
  });
}

/** Lecture sans cave déclarée (ex. retrouver une cave par son adresse). Les offres y sont invisibles. */
export async function sansCave<T>(fn: (tx: Transaction) => Promise<T>, b: Base = base()): Promise<T> {
  return b.transaction(async (tx) => {
    await tx.execute(sql`set local role encave_app`);
    return fn(tx);
  });
}

/** Un identifiant bien formé : rien d'autre n'est cherché en base. */
export const estUuid = (v: string) => z.uuid().safeParse(v).success;
