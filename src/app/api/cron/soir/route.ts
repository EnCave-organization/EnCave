import { adresseAlertes } from "@/lib/alertes";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { configEnvoi, decisionEnvoi, redirigerEnTest } from "@/domaine/notifications/regles";
import type { Bilan } from "@/db/soir";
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
  const alertes: string[] = [];
  let erreurs = 0;
  async function traiter(nom: string, action: () => Promise<Bilan>) {
    const bilan = await action().catch((e) => {
      console.error("Tâche du soir : « " + nom + " » a échoué.", e);
      return { fait: 0, echec: 1, alertes: [] };
    });
    erreurs += bilan.echec;
    if (bilan.echec) alertes.push(nom + " — échecs : " + bilan.echec);
    alertes.push(...bilan.alertes);
    return { fait: bilan.fait, echec: bilan.echec };
  }
  const paiements = await traiter("Paiements expirés", () => libererPourToutes(new Date()));
  const remboursements = await traiter("Remboursements", () => executerRemboursementsPourToutes(new Date()));
  const envois = await traiter("Messages", () => soirPourToutes({ maintenant: new Date() }));
  const reponses = await traiter("Réponses", () => reprendreReponses());

  if (alertes.length) await alerter(alertes).catch((e) => console.error("Envoi du bilan du soir impossible.", e));
  const bilan = { paiements, remboursements, envois, reponses, erreurs };
  // Trace lue par la routine « Garde du soir » (`.claude/routines.md`) : sans elle, un passage réussi est invisible chez Vercel.
  console.log("Tâche du soir terminée.", JSON.stringify(bilan));
  return Response.json(bilan, { status: erreurs ? 500 : 200 });
}

async function alerter(lignes: string[]) {
  const email = adresseAlertes();
  const config = configEnvoi(process.env);
  if (!email || decisionEnvoi(config, email) !== "envoyer") return;
  await envoyerEmail(redirigerEnTest(config, {
    de: { nom: "EnCave", email: config.expediteur! },
    a: { nom: "EnCave", email },
    sujet: "EnCave — points à vérifier ce soir",
    texte: lignes.join("\n"),
    html: "",
  }), { cle: config.cle! });
}
