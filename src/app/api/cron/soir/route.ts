import { reprendreReponses } from "@/db/demandes";
import { soirPourToutes } from "@/db/notifications";

/**
 * E4.2, E4.5 — La tâche du soir (Vercel Cron, `vercel.json`) : rappels de demain, résumé pour la cave,
 * demandes restées sans réponse, et reprise des envois interrompus. Garde-fou D-064 dans `envoyerPourCave`.
 * Protégée par `CRON_SECRET` : sans lui, elle ne fait rien.
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Non autorisé.", { status: 401 });
  const r = await soirPourToutes({ maintenant: new Date() });
  await reprendreReponses().catch((e) => console.error("Tâche du soir : reprise des réponses aux demandes en échec.", e));
  return Response.json(r, { status: r.erreurs ? 500 : 200 });
}
