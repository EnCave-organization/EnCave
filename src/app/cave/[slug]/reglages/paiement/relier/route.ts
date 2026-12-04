import { redirect } from "next/navigation";
import { exigerAccesAction } from "@/app/acces";
import { adresseInscription } from "../inscription";

/**
 * E8.6 — Stripe renvoie ici quand le lien d'inscription a expiré (« refresh_url ») : on en refait un et on y retourne.
 * Réservé au propriétaire connecté ; le compte existe déjà, rien n'est créé deux fois.
 */
export async function GET(_req: Request, { params }: RouteContext<"/cave/[slug]/reglages/paiement/relier">) {
  const { slug } = await params;
  const c = await exigerAccesAction(slug, "reglages_paiement").catch(() => null);
  if (!c) redirect(`/connexion`);
  const r = await adresseInscription(c);
  if ("url" in r) redirect(r.url);
  redirect(`/cave/${slug}/reglages/paiement?erreur=${r.erreur}`);
}
