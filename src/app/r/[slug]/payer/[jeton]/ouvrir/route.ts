import { destinationPaiement, destinationStripe } from "../actions";

/** Le POST natif sort du cadre. Un 303 poursuit en GET, y compris vers Stripe. */
export async function POST(req: Request, ctx: RouteContext<"/r/[slug]/payer/[jeton]/ouvrir">) {
  // La page personnelle impose no-referrer, donc le navigateur peut envoyer Origin: null.
  const site = req.headers.get("sec-fetch-site");
  const memeOrigine = site === null ? req.headers.get("origin") === new URL(req.url).origin : site === "same-origin";
  if (!memeOrigine) return new Response(null, { status: 403 });
  const { slug, jeton } = await ctx.params;
  const fd = await req.formData();
  fd.delete("cadre");
  const moyen = fd.get("moyen");
  const destination = moyen === "twint" || moyen === "carte"
    ? await destinationPaiement(slug, jeton, moyen, fd)
    : await destinationStripe(slug, jeton, fd);
  return new Response(null, { status: 303, headers: { Location: destination } });
}
