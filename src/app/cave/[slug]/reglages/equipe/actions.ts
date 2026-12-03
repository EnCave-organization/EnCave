"use server";
/**
 * Réglages, Équipe : qui entre dans la cave, avec quel rôle (référence, section 9 ; D-075). Propriétaire seulement.
 */
import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { ajouterMembre, changerRole, EquipeRefusee, retirerMembre } from "@/db/connexion";
import { emailValide, estRole } from "@/domaine/connexion/regles";

const page = (slug: string, q: Record<string, string>) => `/cave/${slug}/reglages/equipe?${new URLSearchParams(q)}`;

async function tenter(slug: string, fait: string, fn: () => Promise<unknown>) {
  try {
    await fn();
  } catch (e) {
    if (e instanceof EquipeRefusee) redirect(page(slug, { erreur: e.message }));
    throw e;
  }
  redirect(page(slug, { fait }));
}

export async function ajouterMembreAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "equipe");
  const email = String(fd.get("email") ?? "");
  const nom = String(fd.get("nom") ?? "").trim();
  const role = String(fd.get("role") ?? "");
  if (!nom) redirect(page(slug, { erreur: "Écris le nom de la personne." }));
  if (!emailValide(email)) redirect(page(slug, { erreur: "Cette adresse e-mail n'est pas valable." }));
  if (!estRole(role)) redirect(page(slug, { erreur: "Choisis un rôle." }));
  await tenter(slug, "ajoute", () => ajouterMembre(c.id, { email, nom, role }));
}

export async function changerRoleAction(slug: string, membreId: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "equipe");
  const role = String(fd.get("role") ?? "");
  if (!estRole(role)) redirect(page(slug, { erreur: "Choisis un rôle." }));
  await tenter(slug, "role", () => changerRole(c.id, membreId, role));
}

export async function retirerMembreAction(slug: string, membreId: string) {
  const c = await exigerAccesAction(slug, "equipe");
  await tenter(slug, "retire", () => retirerMembre(c.id, membreId));
}
