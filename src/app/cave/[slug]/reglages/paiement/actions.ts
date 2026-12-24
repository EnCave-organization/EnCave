"use server";
import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { revalidatePath } from "next/cache";
import { enregistrerMentions, oublierCompte } from "@/db/compte-paiement";
import { lireMentions } from "@/domaine/caves/mentions";
import { peutRelierStripe } from "@/connecteurs/paiement/prestataire";
import { adresseInscription } from "./inscription";

/** E8.6 — « Relier mon compte Stripe » : le propriétaire part sur l'inscription hébergée chez Stripe. */
export async function relierStripeAction(slug: string) {
  const c = await exigerAccesAction(slug, "reglages_paiement");
  const r = await adresseInscription(c);
  if ("url" in r) redirect(r.url);
  redirect(`/cave/${slug}/reglages/paiement?erreur=${r.erreur}`);
}

/** E8.6 — L'inscription bloque (mot de passe perdu chez Stripe…) : un nouveau compte Stripe, et on y retourne. */
export async function recommencerStripeAction(slug: string) {
  const c = await exigerAccesAction(slug, "reglages_paiement");
  if (!peutRelierStripe(c) || !(await oublierCompte(c.id))) redirect(`/cave/${slug}/reglages/paiement`);
  const r = await adresseInscription({ ...c, paiementCompte: null, paiementPret: false, paiementTwint: false });
  if ("url" in r) redirect(r.url);
  redirect(`/cave/${slug}/reglages/paiement?erreur=${r.erreur}`);
}

/** TWINT (Stripe) — Les mentions légales et les conditions de la cave, montrées sur sa page de réservation. */
export async function mentionsAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "reglages_paiement");
  const lu = lireMentions({
    raisonSociale: String(fd.get("raisonSociale") ?? ""),
    formeJuridique: String(fd.get("formeJuridique") ?? ""),
    adresse: String(fd.get("adresse") ?? ""),
    conditions: String(fd.get("conditions") ?? ""),
  });
  if (!lu.ok) redirect(`/cave/${slug}/reglages/paiement?${new URLSearchParams({ mentions: lu.erreur })}#mentions`);
  await enregistrerMentions(c.id, lu.valeurs);
  revalidatePath(`/r/${c.slug}`, "layout");
  redirect(`/cave/${slug}/reglages/paiement?fait=mentions#mentions`);
}
