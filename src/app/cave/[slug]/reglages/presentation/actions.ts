"use server";
/**
 * D-116 — Réglages, Page de la cave : langues, histoire, cépages, accès, liens et photos.
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075), comme le module du site.
 */
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { sousLimiteIA } from "@/db/limites";
import { ajouterPhotoCave, enregistrerPresentation, photoEnPremier, proposerHistoire, retirerPhotoCave } from "@/db/page-cave";
import { stockageVercelBlob } from "@/connecteurs/vercel-blob/stockage";
import { traducteurOpenRouter } from "@/connecteurs/openrouter/traducteur";
import { PhotoRefusee } from "@/domaine/offres/photos";
import { TraductionImpossible } from "@/domaine/offres/traduction";
import { ReglagePerime } from "@/domaine/caves/empreinte";
import type { ResultatReglage } from "../formulaire-reglage";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { lireCepages, lireEntier, lireHistoire, lireJours, lireLien, lireLiens, PresentationRefusee, REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";

const cave = (slug: string) => exigerAccesAction(slug, "module");
const page = (slug: string) => `/cave/${slug}/reglages/presentation`;

function rafraichir(slug: string) {
  revalidatePath(page(slug));
  revalidatePath(`/r/${slug}`, "layout");
}

export async function enregistrerPageCave(slug: string, fd: FormData): Promise<ResultatReglage> {
  const c = await exigerAccesAction(slug, "module", null);
  const texte = (k: string) => String(fd.get(k) ?? "");
  let version: string;
  try {
    const siteWeb = texte("siteWeb").trim() ? lireLien(texte("siteWeb")) : null;
    version = await enregistrerPresentation(c.id, {
      // L'ordre de la cave est gardé : sa première langue sert de repli au visiteur.
      langues: [...new Set([...c.langues, ...LANGUES])].filter((l) => fd.getAll("langues").includes(l)),
      // Une langue décochée n'a plus de champ : son histoire est gardée, elle revient si la cave recoche la langue.
      histoire: Object.fromEntries(LANGUES.map((l) => [l, fd.has(`histoire_${l}`) ? lireHistoire(texte(`histoire_${l}`)) : (c.histoire[l] ?? "")])),
      cepages: lireCepages(texte("cepages")),
      gare: texte("gare").replace(/\s+/g, " ").trim(),
      gareMinutes: lireEntier(texte("gareMinutes"), REGLES_PAGE_CAVE.minutesMax, "Minutes à pied"),
      parkingPlaces: lireEntier(texte("parkingPlaces"), REGLES_PAGE_CAVE.placesMax, "Places de parking"),
      accueilCars: fd.get("accueilCars") === "oui",
      liens: lireLiens(texte("liens")).filter((l) => l !== siteWeb),
      siteWeb,
      joursOuverture: lireJours(fd.getAll("jours").map(String)),
    }, undefined, texte("version"));
  } catch (e) {
    if (e instanceof PresentationRefusee) return { erreur: e.message };
    if (e instanceof ReglagePerime) return { perimee: true };
    throw e;
  }
  rafraichir(slug);
  return { version };
}

/** L'IA propose l'histoire dans une autre langue ; rien n'est enregistré, la cave relit d'abord. */
export async function proposerHistoireCave(slug: string, francais: string, vers: Langue): Promise<{ texte?: string; erreur?: string }> {
  const c = await exigerAccesAction(slug, "module", null);
  try {
    return { texte: await proposerHistoire(c.nom, lireHistoire(francais), vers, sousLimiteIA(c.id, traducteurOpenRouter, TraductionImpossible)) };
  } catch (e) {
    if (e instanceof TraductionImpossible || e instanceof PresentationRefusee) return { erreur: e.message };
    return { erreur: "L'IA n'a pas répondu. Réessaie dans un moment." };
  }
}

export async function ajouterPhotoPage(slug: string, fd: FormData): Promise<{ erreur?: string }> {
  const c = await cave(slug);
  const photo = fd.get("photo");
  if (!(photo instanceof Blob)) return { erreur: "Choisis une photo." };
  try {
    await ajouterPhotoCave(c.id, photo, stockageVercelBlob);
  } catch (e) {
    if (e instanceof PhotoRefusee) return { erreur: e.message };
    throw e;
  }
  rafraichir(slug);
  return {};
}

export async function retirerPhotoPage(slug: string, position: number): Promise<void> {
  const c = await cave(slug);
  await retirerPhotoCave(c.id, position, stockageVercelBlob);
  rafraichir(slug);
}

export async function photoPageEnPremier(slug: string, position: number): Promise<void> {
  const c = await cave(slug);
  await photoEnPremier(c.id, position);
  rafraichir(slug);
}
