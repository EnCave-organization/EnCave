/**
 * L'e-mail du code de connexion, derrière le même garde-fou que tous les envois (D-064) :
 * en mode essai rien ne part ; seule une cave de démonstration voit son code à l'écran (D-075).
 */
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { COULEURS_COURRIEL as C, configEnvoi, decisionEnvoi, NOM_COURRIEL, redirigerEnTest } from "@/domaine/notifications/regles";
import { CODE_VALIDITE_MINUTES } from "@/domaine/connexion/regles";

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
        html: `<div style="padding:16px;background:${C.surface};color:${C.ink}"><p>${NOM_COURRIEL}</p><p>Ton code pour te connecter à EnCave :</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${lisible}</p><p>Il est valable ${CODE_VALIDITE_MINUTES} minutes. Si tu n'as rien demandé, ignore ce message.</p></div>`,
      }),
      { cle: config.cle! },
    );
    return config.mode === "reel" ? "envoye" : "test";
  } catch (e) {
    console.error("Code de connexion : envoi impossible.", e);
    return "echec";
  }
}
