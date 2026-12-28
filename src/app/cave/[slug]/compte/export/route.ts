import { exigerAccesAction } from "@/app/acces";
import { lireExportOffres, lireExportReservations, lireExportVisiteurs } from "@/db/export-donnees";
import { FICHIERS_EXPORT, nomFichier, offresCsv, reservationsCsv, visiteursCsv, type FichierExport } from "@/domaine/export/regles";

const LIRE: Record<FichierExport, (caveId: string) => Promise<string>> = {
  offres: async (id) => offresCsv(await lireExportOffres(id)),
  reservations: async (id) => reservationsCsv(await lireExportReservations(id)),
  visiteurs: async (id) => visiteursCsv(await lireExportVisiteurs(id)),
};

/** Section 12 — Les offres, les réservations ou les visiteurs de la cave en CSV, pour le propriétaire seul. */
export async function GET(req: Request, { params }: RouteContext<"/cave/[slug]/compte/export">) {
  const { slug } = await params;
  const cave = await exigerAccesAction(slug, "donnees").catch(() => null);
  if (!cave) return new Response("Accès refusé.", { status: 403 });
  const demande = new URL(req.url).searchParams.get("fichier");
  const fichier = FICHIERS_EXPORT.find((f) => f === demande);
  if (!fichier) return new Response("Fichier inconnu.", { status: 400 });
  const csv = await LIRE[fichier](cave.id);
  return new Response("\uFEFF" + csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${nomFichier(slug, fichier, new Date())}"`,
      "cache-control": "no-store",
    },
  });
}
