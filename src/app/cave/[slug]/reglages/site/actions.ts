"use server";
/**
 * E5.5 — Les réglages du module : couleur et logo de la cave.
 * TODO connexion : vérifier ici que la personne connectée est propriétaire de la cave (Better Auth, fil à part).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { trouverCave } from "@/db/offres";
import { changerLogo, enregistrerCouleur, ReglageModuleRefuse } from "@/db/en-ligne";
import { stockageVercelBlob } from "@/connecteurs/vercel-blob/stockage";
import { PhotoRefusee } from "@/domaine/offres/photos";

async function cave(slug: string) {
  const c = await trouverCave(slug);
  if (!c) throw new Error("Cave introuvable.");
  return c;
}

const page = (slug: string) => `/cave/${slug}/reglages/site`;

function rafraichir(slug: string) {
  revalidatePath(`/cave/${slug}`, "layout");
  revalidatePath(`/r/${slug}`, "layout");
}

export async function enregistrerCouleurCave(slug: string, fd: FormData) {
  const c = await cave(slug);
  try {
    await enregistrerCouleur(c.id, String(fd.get("couleur") ?? ""));
  } catch (e) {
    if (e instanceof ReglageModuleRefuse) redirect(`${page(slug)}?erreur=couleur`);
    throw e;
  }
  rafraichir(slug);
  redirect(`${page(slug)}?fait=couleur`);
}

export async function changerLogoCave(slug: string, fd: FormData | null): Promise<{ erreur?: string }> {
  const c = await cave(slug);
  const logo = fd?.get("logo");
  if (fd && !(logo instanceof Blob)) return { erreur: "Choisis une image." };
  try {
    await changerLogo(c.id, logo instanceof Blob ? logo : null, stockageVercelBlob);
  } catch (e) {
    if (e instanceof ReglageModuleRefuse || e instanceof PhotoRefusee) return { erreur: e.message };
    throw e;
  }
  rafraichir(slug);
  return {};
}
