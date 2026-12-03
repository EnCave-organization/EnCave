"use server";
/**
 * E7 — Les gestes de la page du jour : arrivée ou absence, note après la visite, visiteurs sans réservation.
 * Ouverts aux trois rôles (l'accueil coche les arrivées, section 9). On revient toujours sur la page du jour.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { ajouterSansReservation, noterApresVisite } from "@/db/jour";
import { marquerPresence, SaisieReservationRefusee } from "@/db/reservations";
import { dateLocale } from "@/domaine/calendrier/heure";
import { cleRefusJour } from "@/domaine/jour/regles";

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "").trim();
const page = (slug: string) => `/cave/${slug}/aujourdhui`;

async function faire(slug: string, ecrire: () => Promise<unknown>, fait: string, ancre = "", chemin = page(slug)) {
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) redirect(`${chemin}?erreur=${cleRefusJour(e.message)}${ancre}`);
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${chemin}?fait=${fait}${ancre}`);
}

/** E7.2 — Arrivé ou absent, d'un geste. */
export async function presenceDuJour(slug: string, id: string, statut: "venue" | "absente") {
  const c = await exigerAccesAction(slug, "arrivees");
  await faire(slug, () => marquerPresence(c.id, id, statut, dateLocale(new Date())), statut, `#r-${id}`);
}

/** E7.3 — La note après la visite, depuis la page du jour ou depuis la fiche de la réservation. */
export async function noteDuJour(slug: string, id: string, depuis: "jour" | "fiche", fd: FormData) {
  const c = await exigerAccesAction(slug, "arrivees");
  const fiche = depuis === "fiche";
  await faire(slug, () => noterApresVisite(c.id, id, texte(fd, "note")), "note", fiche ? "" : `#r-${id}`, fiche ? `/cave/${slug}/reservations/${id}` : page(slug));
}

/** E7.6 — Des visiteurs sans réservation : ajoutés au créneau, arrivée cochée. */
export async function sansReservationDuJour(slug: string, offreId: string, heure: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "arrivees");
  await faire(
    slug,
    () => ajouterSansReservation(c, { offreId, date: dateLocale(new Date()), heure, personnes: Number(texte(fd, "personnes")), nom: texte(fd, "nom"), langue: texte(fd, "langue") }),
    "passage",
  );
}
