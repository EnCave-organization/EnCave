import { trouverCavePublique } from "@/db/offres";
import { lireParJeton } from "@/db/lien-personnel";
import { adresseApp, lienPersonnel } from "@/db/notifications";
import { instantDepuis } from "@/domaine/calendrier/heure";
import { fichierAgenda, uidReservation } from "@/domaine/notifications/ics";
import { TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";

/** E4.1 — Le fichier d'agenda d'une réservation, depuis le lien personnel. */
export async function GET(_req: Request, ctx: RouteContext<"/v/[slug]/[jeton]/agenda.ics">) {
  const { slug, jeton } = await ctx.params;
  const cave = await trouverCavePublique(slug);
  const r = cave ? await lireParJeton(cave, jeton, new Date()) : null;
  const debut = r ? instantDepuis(r.date, r.heure) : null;
  if (!cave || !r || !debut || r.etat === "annulee") return new Response("", { status: 404 });
  const titre = r.offreTitre ?? TYPE_OFFRE_PAR_LANGUE[r.langue][r.typeOffre];
  const ics = fichierAgenda({
    uid: uidReservation(r.id),
    debut,
    dureeMinutes: r.dureeMinutes,
    titre: `${titre} · ${cave.nom}`,
    lieu: r.lieu,
    description: lienPersonnel(adresseApp(), slug, jeton),
    maintenant: new Date(),
  });
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}-${r.numero}.ics"`,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
