"use server";
import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { adresseInscription } from "./inscription";

/** E8.6 — « Relier mon compte Stripe » : le propriétaire part sur l'inscription hébergée chez Stripe. */
export async function relierStripeAction(slug: string) {
  const c = await exigerAccesAction(slug, "reglages_paiement");
  const r = await adresseInscription(c);
  if ("url" in r) redirect(r.url);
  redirect(`/cave/${slug}/reglages/paiement?erreur=${r.erreur}`);
}
