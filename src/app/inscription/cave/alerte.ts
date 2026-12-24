import { adresseAlertes } from "@/lib/alertes";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { avisInscription } from "@/domaine/inscription/validation";
import { configEnvoi, decisionEnvoi, redirigerEnTest } from "@/domaine/notifications/regles";

export async function alerterInscription(nom: string, slug: string, inscrit: string, site: string | null, automatique: boolean, nomRegistre?: string | null, antecedent?: string | null) {
  const email = adresseAlertes();
  const config = configEnvoi(process.env);
  if (!email || decisionEnvoi(config, email) !== "envoyer") {
    console.error("Alerte d'inscription retenue. Vérifie ENCAVE_EMAIL_ALERTES et les réglages d'envoi.", slug);
    return;
  }
  const texte = avisInscription(nom, slug, inscrit, site, automatique, nomRegistre, antecedent);
  try {
    await envoyerEmail(redirigerEnTest(config, {
      de: { nom: "EnCave", email: config.expediteur! },
      a: { nom: "EnCave", email },
      sujet: (automatique ? "Cave publiée · " : "Inscription à vérifier · ") + slug,
      texte,
      html: "<pre>" + texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;") + "</pre>",
    }), { cle: config.cle! });
  } catch {
    console.error("Échec de l'alerte d'inscription.", slug);
  }
}
