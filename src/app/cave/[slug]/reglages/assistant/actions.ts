"use server";
/** Section 11 — Couper l'assistant, choisir ce qu'il fait seul. Le propriétaire seul (D-075). */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { reglerAssistant } from "@/db/demandes";
import { delierWhatsApp, NumeroDejaRelie, relierWhatsApp } from "@/db/whatsapp";
import { abonnerApplication, echangerCode, ErreurWhatsApp, numerosDuCompte } from "@/connecteurs/whatsapp/client";
import { configWhatsApp, reliable } from "@/domaine/whatsapp/regles";

export async function reglerAssistantAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "reglages_assistant");
  await reglerAssistant(c.id, { actif: fd.get("actif") === "oui", automatique: fd.get("automatique") === "oui" });
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/cave/${slug}/reglages/assistant?fait=assistant`);
}

/**
 * E6.1 — Fin de l'inscription intégrée de Meta (D-112) : le code devient le jeton du WhatsApp de la cave,
 * EnCave s'abonne à ses messages et garde le numéro. Le propriétaire seul.
 */
export async function relierWhatsAppAction(slug: string, p: { code: string; compte: string; numeroId?: string }): Promise<{ erreur: string } | { ok: true }> {
  const c = await exigerAccesAction(slug, "reglages_assistant");
  const config = configWhatsApp(process.env);
  if (!reliable(config)) return { erreur: "WhatsApp n'est pas encore branché chez EnCave. Rien à faire de ton côté." };
  if (!p.code || !p.compte) return { erreur: "Meta n'a pas terminé l'inscription. Recommence." };
  const o = { version: config.versionApi };
  try {
    const jeton = await echangerCode({ code: p.code, appId: config.appId!, secretApp: config.secretApp! }, o);
    const numeros = await numerosDuCompte(p.compte, jeton, o);
    const n = numeros.find((x) => x.id === p.numeroId) ?? numeros[0];
    if (!n) return { erreur: "Aucun numéro trouvé sur ce compte WhatsApp." };
    await abonnerApplication(p.compte, jeton, o);
    await relierWhatsApp(c.id, { numeroId: n.id, numero: n.numero, compte: p.compte, jeton, cle: config.cle! });
  } catch (e) {
    if (e instanceof NumeroDejaRelie || e instanceof ErreurWhatsApp) return { erreur: e.message };
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  return { ok: true };
}

/** E6.1 — Délier : EnCave oublie le numéro et le jeton ; les demandes déjà reçues restent. */
export async function delierWhatsAppAction(slug: string) {
  const c = await exigerAccesAction(slug, "reglages_assistant");
  await delierWhatsApp(c.id);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`/cave/${slug}/reglages/assistant?fait=whatsapp_delie`);
}
