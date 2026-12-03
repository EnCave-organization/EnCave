"use server";
/**
 * E8.2 — Le visiteur paie. En mode essai (D-079), le prestataire est simulé : le geste confirme le paiement
 * comme le ferait l'avis de Stripe. Tout est revérifié en base (délai, places) au moment même.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCave } from "@/db/offres";
import { confirmerPaiement } from "@/db/paiements";
import { SaisieReservationRefusee } from "@/db/reservations";
import { configPaiement } from "@/connecteurs/paiement/prestataire";
import { MOYENS_PAIEMENT, type MoyenPaiement } from "@/domaine/paiement/choix";

export async function payer(slug: string, jeton: string, moyen: MoyenPaiement, fd: FormData) {
  // Ce geste ne vaut paiement qu'en simulation. En réel, seul l'avis signé du prestataire confirmera.
  if (configPaiement().mode !== "simulation") redirect(`/r/${slug}/payer/${jeton}`);
  const cave = await trouverCave(slug);
  if (!cave || !(MOYENS_PAIEMENT as readonly string[]).includes(moyen)) redirect(`/r/${slug}`);
  const suite = new URLSearchParams();
  for (const k of ["lang", "cadre"]) {
    const v = String(fd.get(k) ?? "");
    if (v) suite.set(k, v);
  }
  const q = suite.size ? `?${suite}` : "";
  let issue: "payee" | "expiree";
  try {
    issue = await confirmerPaiement(cave, jeton, moyen, new Date());
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) redirect(`/r/${slug}/payer/${jeton}${q}`);
    throw e;
  }
  if (issue === "expiree") redirect(`/r/${slug}/payer/${jeton}${q}`);
  // La confirmation (avec le reçu) et l'alerte à la cave partent juste après (mode essai : rien ne part).
  envoyerBientot(cave.id);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/r/${slug}/merci/${jeton}${q}`);
}
