import { exigerAccesAction } from "@/app/acces";
import { lireReleve } from "@/db/paiements";
import { moisValide, releveCsv } from "@/domaine/paiement/regles";

/** E8.5 — Le relevé du mois en CSV (point-virgule, pour Excel en Suisse). */
export async function GET(req: Request, { params }: RouteContext<"/cave/[slug]/paiements/export">) {
  const { slug } = await params;
  const cave = await exigerAccesAction(slug, "paiements").catch(() => null);
  if (!cave) return new Response("Accès refusé.", { status: 403 });
  const mois = new URL(req.url).searchParams.get("mois");
  if (!moisValide(mois)) return new Response("Mois invalide.", { status: 400 });
  const csv = releveCsv(await lireReleve(cave.id, mois));
  return new Response("﻿" + csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="encave-${slug}-paiements-${mois}.csv"`,
      "cache-control": "no-store",
    },
  });
}
