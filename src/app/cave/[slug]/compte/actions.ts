"use server";
/**
 * Remettre la cave de démonstration à zéro (D-081) : avant qu'une personne la teste,
 * sans les traces des essais précédents. Propriétaire seulement, cave fictive seulement.
 */
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { remettreDemoAZero } from "@/db/seed";

export async function remettreDemoAction(slug: string) {
  const cave = await exigerAccesAction(slug, "equipe");
  if (!cave.demonstration) throw new Error("Seule la cave de démonstration se remet à zéro.");
  await remettreDemoAZero(cave.id);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/cave/${slug}/compte?fait=demo`);
}
