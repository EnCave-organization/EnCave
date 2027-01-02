/**
 * Les limites par adresse IP ou domaine (D-099, D-125) : codes de connexion demandés, caves ouvertes.
 * On compte par empreinte (HMAC), jamais l'adresse en clair ; sans cave, jamais lisible par `encave_app`.
 * Même principe que `tentatives_en_ligne` (E5.8), avec la même clé.
 */
import { and, count, eq, gte, lt, sql } from "drizzle-orm";
import { base, type Base, type Transaction } from "./client";
import { limitesAcces } from "./schema";
import { LIMITE_IA, MESSAGE_LIMITE_IA } from "@/domaine/limite-ia";
import { cleFormulaire, empreinte } from "@/domaine/module/regles";

export type TypeLimite = "code" | "cave" | "demande_domaine" | "verification_domaine" | "assistant" | "ia";

/** Plus longue fenêtre de comptage : les lignes plus vieilles sont effacées à chaque ajout. */
const CONSERVATION_MS = 48 * 3_600_000;

/** L'empreinte d'une adresse IP pour ce type de limite (adresse inconnue : une même case, prudente). */
export function empreinteIp(type: TypeLimite, ip: string, cle = cleFormulaire()): string {
  return empreinte(`acces:${type}`, ip || "inconnue", cle);
}

type Ecriture = Base | Transaction;

/** Combien de fois cette adresse IP a été notée pour ce type, depuis `depuis`. */
export async function compterIp(type: TypeLimite, ip: string, depuis: Date, e: Ecriture = base()): Promise<number> {
  const [{ n }] = await e
    .select({ n: count() })
    .from(limitesAcces)
    .where(and(eq(limitesAcces.type, type), eq(limitesAcces.empreinte, empreinteIp(type, ip)), gte(limitesAcces.le, depuis)));
  return n;
}

/** Note une demande ou une ouverture de cave pour cette adresse IP, et efface ce qui est trop ancien. */
export async function noterIp(type: TypeLimite, ip: string, maintenant: Date, e: Ecriture = base()): Promise<void> {
  await e.insert(limitesAcces).values({ type, empreinte: empreinteIp(type, ip), le: maintenant });
  await e.delete(limitesAcces).where(lt(limitesAcces.le, new Date(maintenant.getTime() - CONSERVATION_MS)));
}

/** Verrous conservés jusqu’au commit. Toujours prendre les catégories dans le même ordre. */
export async function verrouiller(tx: Transaction, categorie: string, cle: string) {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${categorie}), hashtext(${cle}))`);
}

/** Sérialise le comptage et l'ajout, même si plusieurs adresses sollicitent le même domaine. */
export async function autoriserPublication(tx: Transaction, domaine: string | null, maximum: number, maintenant: Date) {
  if (!domaine) return true;
  const type = "verification_domaine";
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${empreinteIp(type, domaine)}))`);
  await noterIp(type, domaine, maintenant, tx);
  return await compterIp(type, domaine, new Date(maintenant.getTime() - 3_600_000), tx) <= maximum;
}

/** Compte un usage de l'IA par cette cave, ou refuse sans le compter. Le verrou tient même si cent appels partent ensemble. */
export function reserverAppelIA(type: "ia" | "assistant", caveId: string, maximum: number, maintenant: Date = new Date(), b: Base = base()): Promise<boolean> {
  return b.transaction(async (tx) => {
    await verrouiller(tx, type, caveId);
    if ((await compterIp(type, caveId, new Date(maintenant.getTime() - 3_600_000), tx)) >= maximum) return false;
    await noterIp(type, caveId, maintenant, tx);
    return true;
  });
}

/**
 * D-205 — Le même appel à l'IA, compté juste avant de partir : ce que nos règles refusent avant l'IA ne compte pas.
 * Au-delà de la limite, rien ne part et `Erreur` suit le chemin d'une panne de l'IA, que chaque écran sait déjà dire.
 */
export function sousLimiteIA<A extends unknown[], R>(caveId: string, appel: (...a: A) => Promise<R>, Erreur: new (message: string) => Error, b?: Base): (...a: A) => Promise<R> {
  return async (...a) => {
    if (!(await reserverAppelIA("ia", caveId, LIMITE_IA.appelsParHeure, new Date(), b))) throw new Erreur(MESSAGE_LIMITE_IA);
    return appel(...a);
  };
}
