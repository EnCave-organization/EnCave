"use server";
/**
 * E2.4 — Prévenir les visiteurs d'une fermeture : envoyer, noter un appel, renvoyer un message pas parti.
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075), puis revient à l'écran d'où elle part.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { envoyerBientot } from "@/app/envois";
import { annulerAppel, noterAppel, prevenirVisiteurs, reessayerPrevenir } from "@/db/prevenir-fermeture";
import { peutPrevenir } from "../../reservations/envoi";
import { retourValide } from "../../retour";

const cave = (slug: string) => exigerAccesAction(slug, "gerer_reservations");

/** `f` garde dépliée la liste de cette fermeture. */
function revenir(slug: string, retour: FormDataEntryValue | null, params: Record<string, string>): never {
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${(retourValide(slug, retour) ?? `/cave/${slug}/agenda/fermetures`).split("?")[0]}?${new URLSearchParams(params)}`);
}

export async function prevenir(slug: string, fermetureId: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "gerer_reservations", null);
  const { nouveaux, deja, inchanges } = await prevenirVisiteurs(c.id, fermetureId, fd.getAll("qui").map(String), String(fd.get("mot") ?? ""), (email) => peutPrevenir(c, email), new Date());
  envoyerBientot(c.id);
  // Un second toucher ne renvoie rien : il compte ceux que le premier a servis. Un écran périmé, lui, ne promet pas un envoi.
  const partis = nouveaux + deja;
  revenir(slug, null, partis ? { fait: "prevenus", rf: String(partis), f: fermetureId } : { fait: inchanges ? "inchange" : "rien", f: fermetureId });
}

export async function jAiAppele(slug: string, fermetureId: string, reservationId: string, fd: FormData) {
  const c = await cave(slug);
  const note = await noterAppel(c.id, fermetureId, reservationId, new Date());
  revenir(slug, fd.get("retour"), { fait: note ? "appele" : "inchange", f: fermetureId, r: reservationId });
}

export async function annulerAppelAction(slug: string, fermetureId: string, reservationId: string, fd: FormData) {
  const c = await cave(slug);
  await annulerAppel(c.id, fermetureId, reservationId);
  revenir(slug, fd.get("retour"), { f: fermetureId });
}

export async function reessayer(slug: string, fermetureId: string, reservationId: string, fd: FormData) {
  const c = await cave(slug);
  const remis = await reessayerPrevenir(c.id, fermetureId, reservationId, new Date());
  envoyerBientot(c.id);
  revenir(slug, fd.get("retour"), { fait: remis ? "repart" : "inchange", f: fermetureId, r: reservationId });
}
