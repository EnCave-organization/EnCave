"use server";
import { exigerAccesAction } from "@/app/acces";
/**
 * Les actions de la cave sur son calendrier (E2) : disponibilités d'une offre, fermetures, blocages.
 * Chaque action revient à l'écran d'où elle part (`retour`) avec un message.
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  ajouterDateOffre,
  ajouterFermeture,
  ajouterHoraires,
  deplacerDateOffre,
  basculerHoraire,
  bloquerCreneau,
  changerModeDisponibilite,
  debloquerCreneau,
  definirIncompatibles,
  retirerDateOffre,
  retirerFermeture,
  SaisieCalendrierRefusee,
} from "@/db/calendrier";
import { cleDuMessage } from "@/domaine/calendrier/regles";
import { envoyerBientot } from "@/app/envois";
import type { ModeDisponibilite } from "@/domaine/calendrier/choix";
import { retourValide } from "./retour";

const cave = (slug: string) => exigerAccesAction(slug, "gerer_reservations");

function avecParams(chemin: string, params: Record<string, string | undefined>): string {
  const [base, requete = ""] = chemin.split("?");
  const q = new URLSearchParams(requete);
  for (const k of ["fait", "erreur", "avant", "co", "cd", "ch", "rf"]) q.delete(k);
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}

/** Exécute l'écriture ; une saisie refusée revient à l'écran avec la clé du message. */
type Extra = Record<string, string | undefined>;

async function faire(slug: string, fd: FormData, ecrire: () => Promise<unknown>, fait: string, extra: Extra | (() => Extra) = {}) {
  const retour = retourValide(slug, fd.get("retour")) ?? `/cave/${slug}/offres`;
  const avant = String(fd.get("avant") ?? "") || undefined;
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof SaisieCalendrierRefusee) redirect(avecParams(retour, { erreur: cleDuMessage(e.message) ?? "autre" }));
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(avecParams(retour, { fait, avant, ...(typeof extra === "function" ? extra() : extra) }));
}

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "").trim();

export async function choisirMode(slug: string, offreId: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => changerModeDisponibilite(c.id, offreId, texte(fd, "mode") as ModeDisponibilite), "mode");
}

export async function basculer(slug: string, offreId: string, fd: FormData) {
  const c = await cave(slug);
  const [jour, heure] = texte(fd, "cle").split("|");
  await faire(slug, fd, () => basculerHoraire(c.id, offreId, Number(jour), heure ?? ""), "horaire");
}

export async function ajouterHeure(slug: string, offreId: string, fd: FormData) {
  const c = await cave(slug);
  const jours = fd.getAll("jours").map(Number);
  await faire(slug, fd, () => ajouterHoraires(c.id, offreId, jours, texte(fd, "heure")), "heure");
}

export async function ajouterDate(slug: string, offreId: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => ajouterDateOffre(c.id, offreId, texte(fd, "date"), texte(fd, "heure"), new Date()), "date");
}

/** Glisser une date d'événement vers un autre jour (agenda, vue semaine). */
export async function deplacerDate(slug: string, offreId: string, dateId: string, fd: FormData) {
  const c = await cave(slug);
  // Les visiteurs de cette date sont prévenus (E3, D-062) : leurs messages partent après la réponse (E4.1).
  envoyerBientot(c.id);
  await faire(slug, fd, () => deplacerDateOffre(c.id, offreId, dateId, texte(fd, "date"), new Date()), "date-deplacee");
}

export async function retirerDate(slug: string, offreId: string, dateId: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => retirerDateOffre(c.id, offreId, dateId), "date-retiree");
}

export async function enregistrerIncompatibles(slug: string, offreId: string, fd: FormData) {
  const c = await cave(slug);
  const autres = fd.getAll("incompatibles").map(String);
  // Absente : une page ouverte avant cette version, la liste est remplacée comme avant.
  const affichees = fd.has("affichees") ? texte(fd, "affichees").split(",").filter(Boolean) : undefined;
  await faire(slug, fd, () => definirIncompatibles(c.id, offreId, autres, undefined, affichees), "incompatibles");
}

export async function nouvelleFermeture(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "gerer_reservations", null);
  // Les réservations déjà prises ces jours-là ne sont pas annulées : leur nombre revient avec le message (`rf`).
  let touchees = 0;
  const ecrire = async () => {
    touchees = (await ajouterFermeture(c.id, { du: texte(fd, "du"), au: texte(fd, "au"), motif: texte(fd, "motif") })).reservations;
  };
  await faire(slug, fd, ecrire, "fermeture", () => ({ rf: touchees ? String(touchees) : undefined }));
}

export async function supprimerFermeture(slug: string, fermetureId: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => retirerFermeture(c.id, fermetureId), "fermeture-retiree");
}

/** E2.7 — Bloquer d'un geste. Le message propose « Annuler » (débloquer). */
export async function bloquer(slug: string, offreId: string, date: string, heure: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => bloquerCreneau(c.id, offreId, date, heure, texte(fd, "motif") || "Bloqué à la main", new Date()), "bloque", { co: offreId, cd: date, ch: heure });
}

export async function debloquer(slug: string, offreId: string, date: string, heure: string, fd: FormData) {
  const c = await cave(slug);
  await faire(slug, fd, () => debloquerCreneau(c.id, offreId, date, heure), "debloque", { co: offreId, cd: date, ch: heure });
}
