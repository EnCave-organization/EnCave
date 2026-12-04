import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCave } from "@/db/offres";
import { confirmerPaiementStripe } from "@/db/paiements";

/**
 * E8.2 — Le visiteur revient de la page de paiement Stripe. On relit la session chez Stripe et on confirme
 * tout de suite, sans attendre l'avis de Stripe (qui arrive aussi ; le second ne fait rien).
 * L'adresse ne prouve rien : seule la session relue chez Stripe, sur le compte de la cave, compte.
 */
export async function GET(req: Request, ctx: RouteContext<"/r/[slug]/payer/[jeton]/retour">) {
  const { slug, jeton } = await ctx.params;
  const url = new URL(req.url);
  const session = url.searchParams.get("session") ?? "";
  const suite = new URLSearchParams();
  for (const k of ["lang", "cadre"]) {
    const v = url.searchParams.get(k);
    if (v) suite.set(k, v);
  }
  const q = suite.size ? `?${suite}` : "";
  const cave = await trouverCave(slug);
  if (!cave?.paiementCompte || !/^cs_[A-Za-z0-9_]+$/.test(session)) redirect(`/r/${slug}/payer/${jeton}${q}`);
  const { issue } = await confirmerPaiementStripe(cave.paiementCompte, session, new Date()).catch((e) => {
    console.error("Retour de Stripe : session illisible.", e instanceof Error ? e.message : e);
    return { issue: "attente" as const };
  });
  if (issue === "payee" || issue === "rembourse") {
    envoyerBientot(cave.id);
    revalidatePath(`/cave/${slug}`, "layout");
  }
  if (issue === "payee") redirect(`/r/${slug}/merci/${jeton}${q}`);
  redirect(`/r/${slug}/payer/${jeton}${q}${q ? "&" : "?"}${issue === "attente" ? "attente=1" : "erreur=expiree"}`);
}
