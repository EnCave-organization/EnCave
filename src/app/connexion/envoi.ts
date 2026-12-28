/**
 * L'e-mail du code de connexion, derrière le même garde-fou que tous les envois (D-064) :
 * en mode essai rien ne part ; seule une cave de démonstration voit son code à l'écran (D-075).
 */
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { COULEURS_COURRIEL as C, configEnvoi, decisionEnvoi, redirigerEnTest } from "@/domaine/notifications/regles";
import { CODE_VALIDITE_MINUTES } from "@/domaine/connexion/regles";
import { adresseApp } from "@/lib/url-site";

/**
 * Le vrai logo (test de Sam, étape 1.1). L'image vient toujours du site public : le dev est derrière une connexion, aucune boîte ne l'y lirait.
 * Image bloquée ou absente : le nom s'écrit à sa place, dans les mêmes caractères.
 */
function logo(): string {
  const hote = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const base = hote ? `https://${hote}` : adresseApp();
  return `<img src="${base}/courriel/encave.png" alt="EnCave" width="156" height="55" style="display:block;border:0;font-family:Georgia,'Times New Roman',serif;font-size:18px;font-weight:700;color:${C.ink}">`;
}

export type EnvoiCode = "envoye" | "test" | "retenu" | "echec";

export async function envoyerCode(email: string, code: string): Promise<EnvoiCode> {
  const config = configEnvoi(process.env);
  if (decisionEnvoi(config, email) !== "envoyer") return "retenu";
  const lisible = `${code.slice(0, 3)} ${code.slice(3)}`;
  try {
    await envoyerEmail(
      redirigerEnTest(config, {
        de: { nom: "EnCave", email: config.expediteur! },
        a: { nom: "", email },
        sujet: "Ton code de connexion EnCave",
        texte: `Ton code pour te connecter à EnCave : ${lisible}\n\nIl est valable ${CODE_VALIDITE_MINUTES} minutes. Si tu n'as rien demandé, ignore ce message.`,
        html: `<div style="padding:16px;background:${C.surface};color:${C.ink}"><p style="margin:0">${logo()}</p><p>Ton code pour te connecter à EnCave :</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${lisible}</p><p>Il est valable ${CODE_VALIDITE_MINUTES} minutes. Si tu n'as rien demandé, ignore ce message.</p></div>`,
      }),
      { cle: config.cle! },
    );
    return config.mode === "reel" ? "envoye" : "test";
  } catch (e) {
    console.error("Code de connexion : envoi impossible.", e);
    return "echec";
  }
}
