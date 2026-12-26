import { adresseAlertes } from "@/lib/alertes";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { adresseApp } from "@/db/notifications";
import { PAGE_VALIDER } from "@/domaine/connexion/regles";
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
  // Une cave publiée d'office n'a rien à valider : pas de lien.
  const lien = automatique ? null : adresseApp() + PAGE_VALIDER;
  const avant = "Appelle la cave, puis valide-la ici :";
  const apres = "Connecte-toi avec l'adresse qui a reçu cet e-mail.";
  const echapper = (t: string) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  try {
    await envoyerEmail(redirigerEnTest(config, {
      de: { nom: "EnCave", email: config.expediteur! },
      a: { nom: "EnCave", email },
      sujet: (automatique ? "Cave publiée · " : "Inscription à vérifier · ") + slug,
      texte: lien ? `${texte}\n\n${avant}\n${lien}\n${apres}` : texte,
      html: `<div style="font:15px/24px Arial,sans-serif;white-space:pre-line">${echapper(texte)}${lien ? `\n\n<b>${avant}</b>\n<a href="${echapper(lien)}">${echapper(lien)}</a>\n${apres}` : ""}</div>`,
    }), { cle: config.cle! });
  } catch {
    console.error("Échec de l'alerte d'inscription.", slug);
  }
}
