"use server";
/**
 * E7 — Les gestes de la page du jour : arrivée ou absence, note après la visite, visiteurs sans réservation.
 * Ouverts aux trois rôles (l'accueil coche les arrivées, section 9). On revient toujours sur la page du jour.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { ajouterSansReservation, noterApresVisite, reglerMessage } from "@/db/jour";
import { marquerPasOuvert, masquerListe } from "@/db/premiers-pas";
import { PAS_OUVRABLES, type PasOuvrable } from "@/domaine/inscription/choix";
import { marquerPresence, PremierEnvoiArrive, SaisieReservationRefusee } from "@/db/reservations";
import { dateLocale } from "@/domaine/calendrier/heure";
import { cleRefusJour } from "@/domaine/jour/regles";

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "").trim();
const page = (slug: string) => `/cave/${slug}/aujourdhui`;

async function faire(slug: string, ecrire: () => Promise<unknown>, fait: string, ancre = "", chemin = page(slug)) {
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof PremierEnvoiArrive) throw e;
    if (e instanceof SaisieReservationRefusee) redirect(`${chemin}?erreur=${cleRefusJour(e.message)}${ancre}`);
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${chemin}?fait=${fait}${ancre}`);
}

/** E7.2 — Arrivé ou absent, d'un geste. */
export async function presenceDuJour(slug: string, id: string, statut: "venue" | "absente", version: string) {
  const c = await exigerAccesAction(slug, "arrivees");
  await faire(slug, () => marquerPresence(c.id, id, statut, dateLocale(new Date()), undefined, version ?? ""), statut, `#r-${id}`);
}

/** E7.3 — La note après la visite, depuis la page du jour ou depuis la fiche de la réservation. */
export async function noteDuJour(slug: string, id: string, depuis: "jour" | "fiche", fd: FormData) {
  const c = await exigerAccesAction(slug, "arrivees", null);
  const fiche = depuis === "fiche";
  await faire(slug, () => noterApresVisite(c.id, id, texte(fd, "note")), "note", fiche ? "" : `#r-${id}`, fiche ? `/cave/${slug}/reservations/${id}` : page(slug));
}

/** « C'est réglé » sur un message non parti : la cave a prévenu le visiteur elle-même. */
export async function messageRegle(slug: string, id: string) {
  const c = await exigerAccesAction(slug, "gerer_reservations");
  await faire(slug, () => reglerMessage(c.id, id), "message-regle");
}

/** E7.6 — Des visiteurs sans réservation : ajoutés au créneau, arrivée cochée. Rend le premier envoi s'il était arrivé avec un autre groupe. */
export async function sansReservationDuJour(slug: string, offreId: string, heure: string, fd: FormData): Promise<{ message: string; reservationId: string } | void> {
  const c = await exigerAccesAction(slug, "arrivees", null);
  const s = { offreId, date: dateLocale(new Date()), heure, personnes: Number(texte(fd, "personnes")), nom: texte(fd, "nom"), langue: texte(fd, "langue"), cleSoumission: texte(fd, "soumission") };
  try {
    await faire(slug, () => ajouterSansReservation(c, s), "passage");
  } catch (e) {
    if (e instanceof PremierEnvoiArrive) return { message: e.message, reservationId: e.reservationId };
    throw e;
  }
}

/* ---------- D-099 — Premier jour : la liste « Pour aller plus loin » (propriétaire seulement) ---------- */

/** « Masquer » : la liste ne revient plus. */
export async function masquerListeAction(slug: string) {
  const c = await exigerAccesAction(slug, "module");
  await masquerListe(c.id);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(page(slug));
}

/** Où mène chaque entrée qui se coche en l'ouvrant. */
const DESTINATIONS: Record<PasOuvrable, string> = { module: "reglages/site", messages: "reglages/messages" };

/** Ouvrir « le module sur ton site » ou « relire tes messages » : l'entrée se coche, puis on y va. */
export async function ouvrirPasAction(slug: string, cle: string) {
  const c = await exigerAccesAction(slug, "module");
  if (!(PAS_OUVRABLES as readonly string[]).includes(cle)) throw new Error("Étape inconnue.");
  await marquerPasOuvert(c.id, cle as PasOuvrable);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/cave/${slug}/${DESTINATIONS[cle as PasOuvrable]}`);
}
