import { fluxReservations } from "@/db/agendas";

/**
 * E2.6 — Le flux iCal des réservations de la cave, que la cave ajoute à Google Agenda ou Outlook « par URL ».
 * L'adresse porte un jeton secret (table `flux_jetons`, régénérable). Slug inconnu et mauvais jeton :
 * la même réponse vide, sans cookie, pour qu'on ne devine rien. Jamais de cache, jamais indexé.
 */
const ENTETES = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };

export async function GET(_req: Request, ctx: RouteContext<"/flux/[slug]/[jeton]/reservations.ics">) {
  const { slug, jeton } = await ctx.params;
  const ics = await fluxReservations(slug, jeton, new Date());
  if (ics === null) return new Response("", { status: 404, headers: ENTETES });
  return new Response(ics, { headers: { ...ENTETES, "Content-Type": "text/calendar; charset=utf-8" } });
}
