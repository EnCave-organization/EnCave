/**
 * E5.6 — Le code QR de la page de réservation, en image à télécharger et imprimer pour le caveau
 * (campagne E5 du vigneron : le dessin de la page ne s'enregistrait pas d'un appui long).
 */
import QRCode from "qrcode";
import { exigerAccesAction } from "@/app/acces";
import { adresseApp } from "@/db/notifications";

export async function GET(_: Request, ctx: RouteContext<"/cave/[slug]/reglages/site/qr.png">) {
  const { slug } = await ctx.params;
  const cave = await exigerAccesAction(slug, "module").catch(() => null);
  if (!cave) return new Response("Introuvable", { status: 404 });
  const image = await QRCode.toBuffer(`${adresseApp()}/r/${cave.slug}`, { type: "png", width: 1200, margin: 2, errorCorrectionLevel: "M" });
  return new Response(new Uint8Array(image), {
    headers: {
      "content-type": "image/png",
      "content-disposition": `attachment; filename="reservation-${cave.slug}.png"`,
      "cache-control": "private, no-store",
    },
  });
}
