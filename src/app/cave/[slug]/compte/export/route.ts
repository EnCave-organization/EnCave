import { exigerAccesAction } from "@/app/acces";
import { lireExportReservations, lireExportVisiteurs } from "@/db/export-donnees";
import { nomFichier, reservationsCsv, visiteursCsv } from "@/domaine/export/regles";

/** Section 12 — Les réservations ou les visiteurs de la cave en CSV, pour le propriétaire seul. */
export async function GET(req: Request, { params }: RouteContext<"/cave/[slug]/compte/export">) {
  const { slug } = await params;
  const cave = await exigerAccesAction(slug, "donnees").catch(() => null);
  if (!cave) return new Response("Accès refusé.", { status: 403 });
  const fichier = new URL(req.url).searchParams.get("fichier");
  if (fichier !== "reservations" && fichier !== "visiteurs") return new Response("Fichier inconnu.", { status: 400 });
  const csv = fichier === "reservations" ? reservationsCsv(await lireExportReservations(cave.id)) : visiteursCsv(await lireExportVisiteurs(cave.id));
  return new Response("\uFEFF" + csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nomFichier(slug, fichier, new Date())}"`,
      "cache-control": "no-store",
    },
  });
}
