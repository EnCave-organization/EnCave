import { envoyerEmail } from "@/connecteurs/brevo/client";
import { adresseApp } from "@/db/notifications";
import { configEnvoi, decisionEnvoi, redirigerEnTest } from "@/domaine/notifications/regles";

const echapper = (t: string) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** La cave attendait une réponse (D-125) : on lui dit qu'elle est validée. Le garde-fou des envois (D-064) s'applique. Rend faux si rien n'est parti. */
export async function prevenirCaveValidee(slug: string, nom: string, email: string | null): Promise<boolean> {
  const config = configEnvoi(process.env);
  if (!email || decisionEnvoi(config, email) !== "envoyer") {
    console.error("Cave validée, mais pas prévenue par e-mail. Vérifie son adresse et les réglages d'envoi.", slug);
    return false;
  }
  const page = `${adresseApp()}/r/${slug}`;
  const cave = `${adresseApp()}/cave/${slug}/aujourdhui`;
  const debut = `Bonjour,\n\nC'est vérifié : ta cave, ${nom}, est ouverte sur EnCave. Dès qu'une offre est publiée, tes visiteurs peuvent la réserver. Si des messages les attendaient, ils partent maintenant.`;
  const lien = (adresse: string) => `<a href="${echapper(adresse)}">${echapper(adresse)}</a>`;
  const corps = (l: (adresse: string) => string, t: (texte: string) => string) =>
    `${t(debut)}\n\nTa page de réservation, à partager :\n${l(page)}\n\nTon agenda et tes réservations :\n${l(cave)}`;
  try {
    await envoyerEmail(redirigerEnTest(config, {
      de: { nom: "EnCave", email: config.expediteur! },
      a: { nom, email },
      sujet: `Ta cave est validée · ${nom}`,
      texte: corps((a) => a, (t) => t),
      html: `<div style="font:15px/24px Arial,sans-serif;white-space:pre-line">${corps(lien, echapper)}</div>`,
    }), { cle: config.cle! });
    return true;
  } catch {
    console.error("Échec de l'e-mail à la cave validée.", slug);
    return false;
  }
}
