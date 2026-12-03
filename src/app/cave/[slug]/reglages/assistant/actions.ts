"use server";
/** Section 11 — Couper l'assistant, choisir ce qu'il fait seul. Le propriétaire seul (D-075). */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { reglerAssistant } from "@/db/demandes";

export async function reglerAssistantAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "reglages_assistant");
  await reglerAssistant(c.id, { actif: fd.get("actif") === "oui", automatique: fd.get("automatique") === "oui" });
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/cave/${slug}/reglages/assistant?fait=assistant`);
}
