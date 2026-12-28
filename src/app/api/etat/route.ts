import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { interrogerBase } from "@/db/etat";

/**
 * L'adresse que regarde le service d'alerte (`docs/technique/alerte-panne.md`) : le site répond, la base aussi.
 * Le service passe toutes les 5 minutes. La base gratuite de Neon s'endort après 5 minutes et a 100 heures par mois :
 * la réveiller à chaque passage les épuiserait en 17 jours, et couperait le site. Elle est donc interrogée une fois
 * par demi-heure. Une panne n'est jamais gardée : tant que la base ne répond pas, chaque passage la redemande.
 */
export const maxDuration = 20;

const DEMI_HEURE_MS = 30 * 60_000;

/**
 * La demi-heure fait partie de la clé : un ancien « oui » ne sert jamais pour la suivante.
 * Le délai (8 secondes) est compté dans la question : une réponse arrivée trop tard n'est pas gardée comme un « oui ».
 */
const baseRepond = unstable_cache(async (demiHeure: number) => {
  await interrogerBase();
  return demiHeure;
}, ["etat-base"], { revalidate: 3600 });

const reponse = (texte: string, status: number) => new Response(texte, { status, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

export async function GET() {
  await connection();
  try {
    await baseRepond(Math.floor(Date.now() / DEMI_HEURE_MS));
    return reponse("EnCave va bien.", 200);
  } catch (e) {
    console.error("État : la base ne répond pas.", e instanceof Error ? e.message : e);
    return reponse("La base ne répond pas.", 503);
  }
}
