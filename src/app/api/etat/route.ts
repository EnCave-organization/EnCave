import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { sansCave } from "@/db/client";

/**
 * L'adresse que regarde le service d'alerte (`docs/technique/alerte-panne.md`) : le site répond, la base aussi.
 * Le service passe toutes les 5 minutes. La base gratuite de Neon s'endort après 5 minutes et a 100 heures par mois :
 * la réveiller à chaque passage les épuiserait en 17 jours, et couperait le site. Elle est donc interrogée une fois
 * par demi-heure. Une panne n'est jamais gardée : tant que la base ne répond pas, chaque passage la redemande.
 */
export const maxDuration = 20;

const DEMI_HEURE_MS = 30 * 60_000;
const DELAI_BASE_MS = 8_000;

/** La demi-heure fait partie de la clé : un ancien « oui » ne sert jamais pour la suivante. */
const baseRepond = unstable_cache(async (demiHeure: number) => {
  await sansCave((tx) => tx.execute(sql`select 1`));
  return demiHeure;
}, ["etat-base"], { revalidate: 3600 });

const reponse = (texte: string, status: number) => new Response(texte, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function GET() {
  await connection();
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const tropLong = new Promise<never>((_, refuser) => {
    minuteur = setTimeout(() => refuser(new Error("La base n'a pas répondu à temps.")), DELAI_BASE_MS);
  });
  try {
    await Promise.race([baseRepond(Math.floor(Date.now() / DEMI_HEURE_MS)), tropLong]);
    return reponse("EnCave va bien.", 200);
  } catch (e) {
    console.error("État : la base ne répond pas.", e instanceof Error ? e.message : e);
    return reponse("La base ne répond pas.", 503);
  } finally {
    clearTimeout(minuteur);
  }
}
