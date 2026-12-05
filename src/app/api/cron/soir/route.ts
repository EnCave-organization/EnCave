import { reprendreReponses } from "@/db/demandes";
import { soirPourToutes } from "@/db/notifications";
import { executerRemboursementsPourToutes, libererPourToutes } from "@/db/paiements";
import { memeTexte } from "../../secret";

/**
 * E4.2, E4.5 — La tâche du soir (Vercel Cron, `vercel.json`) : rappels de demain, résumé pour la cave,
 * demandes restées sans réponse, et reprise des envois interrompus. Garde-fou D-064 dans `envoyerPourCave`.
 * Protégée par `CRON_SECRET` : sans lui, elle ne fait rien.
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !memeTexte(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Non autorisé.", { status: 401 });
  // E8 — Les paiements jamais faits rendent leurs places (elles ne comptaient déjà plus après 15 minutes).
  await libererPourToutes(new Date()).catch((e) => console.error("Tâche du soir : paiements expirés.", e));
  // E8.3 — Les remboursements Stripe restés en route (réseau coupé juste après l'action) repartent, sans doublon.
  await executerRemboursementsPourToutes(new Date()).catch((e) => console.error("Tâche du soir : remboursements.", e));
  const r = await soirPourToutes({ maintenant: new Date() });
  await reprendreReponses().catch((e) => console.error("Tâche du soir : reprise des réponses aux demandes en échec.", e));
  return Response.json(r, { status: r.erreurs ? 500 : 200 });
}
