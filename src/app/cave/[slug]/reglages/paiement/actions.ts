"use server";
import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { oublierCompte } from "@/db/compte-paiement";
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
  if (!(await oublierCompte(c.id))) redirect(`/cave/${slug}/reglages/paiement`);
  const r = await adresseInscription({ ...c, paiementCompte: null, paiementPret: false, paiementTwint: false });
  if ("url" in r) redirect(r.url);
  redirect(`/cave/${slug}/reglages/paiement?erreur=${r.erreur}`);
}
