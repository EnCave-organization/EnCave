"use server";
/**
 * E4.3 — Ce que le visiteur fait avec son lien personnel. Sans compte : le jeton de l'adresse
 * est la seule clé, et chaque action revérifie les conditions de l'offre au moment même.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCavePublique } from "@/db/offres";
import { accepterPrixParVisiteur, annulerParVisiteur, changerHeureParVisiteur } from "@/db/lien-personnel";
import { SaisieReservationRefusee } from "@/db/reservations";

async function faire(slug: string, jeton: string, ecrire: (cave: NonNullable<Awaited<ReturnType<typeof trouverCavePublique>>>) => Promise<void>, fait: string) {
  const cave = await trouverCavePublique(slug);
  const page = `/v/${slug}/${jeton}`;
  if (!cave) redirect(page);
  try {
    await ecrire(cave);
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) redirect(`${page}?erreur=1`);
    throw e;
  }
  // Le message au visiteur et l'alerte à la cave partent juste après la réponse (E4.1, E4.4).
  envoyerBientot(cave.id);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${page}?fait=${fait}`);
}

export async function annulerVisite(slug: string, jeton: string) {
  await faire(slug, jeton, (c) => annulerParVisiteur(c, jeton, new Date()), "annulee");
}

export async function changerHeure(slug: string, jeton: string, fd: FormData) {
  await faire(slug, jeton, (c) => changerHeureParVisiteur(c, jeton, String(fd.get("heure") ?? ""), new Date()), "heure");
}

export async function accepterPrix(slug: string, jeton: string) {
  await faire(slug, jeton, (c) => accepterPrixParVisiteur(c, jeton, new Date()), "accepte");
}
