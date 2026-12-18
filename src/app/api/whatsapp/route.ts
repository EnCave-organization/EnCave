import { analyseurOpenRouter } from "@/connecteurs/openrouter/assistant";
import { transcripteurVisiteur } from "@/connecteurs/openrouter/dictee";
import { traiterMessages } from "@/db/whatsapp-entrant";
import { configWhatsApp, lireWebhook, signatureValide } from "@/domaine/whatsapp/regles";
import { memeTexte } from "../secret";

/**
 * E6.1 — Le webhook de Meta (D-113) : les messages WhatsApp des visiteurs aux caves reliées.
 * GET : Meta vérifie l'adresse une fois (jeton de `WHATSAPP_JETON_VERIFICATION`).
 * POST : un avis n'est cru que signé par le secret de l'application. Le message est lu avant de répondre :
 * une erreur rend 500 et Meta renvoie l'avis plus tard ; un avis renvoyé ne compte qu'une fois.
 */
export const maxDuration = 60;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const attendu = configWhatsApp(process.env).jetonVerification;
  if (!attendu || q.get("hub.mode") !== "subscribe" || !memeTexte(q.get("hub.verify_token") ?? "", attendu)) return new Response("Refusé.", { status: 403 });
  return new Response(q.get("hub.challenge") ?? "");
}

export async function POST(req: Request) {
  const config = configWhatsApp(process.env);
  if (!config.secretApp) return new Response("WhatsApp n'est pas branché.", { status: 404 });
  const corps = await req.text();
  if (!signatureValide(corps, req.headers.get("x-hub-signature-256"), config.secretApp)) return new Response("Signature refusée.", { status: 401 });
  let lu: unknown;
  try {
    lu = JSON.parse(corps);
  } catch {
    return new Response("Avis illisible.", { status: 400 });
  }
  const { messages, echos } = lireWebhook(lu);
  try {
    await traiterMessages(messages, echos, { config, analyseur: analyseurOpenRouter, transcrire: transcripteurVisiteur });
  } catch (e) {
    console.error("WhatsApp : message non traité, Meta le renverra.", e instanceof Error ? e.message : e);
    return new Response("Erreur.", { status: 500 });
  }
  return new Response("ok");
}
