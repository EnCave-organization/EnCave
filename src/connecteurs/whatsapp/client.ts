/**
 * WhatsApp : l'API Cloud de Meta (D-112). EnCave est « fournisseur technique » : la cave relie son numéro par
 * l'inscription intégrée de Meta (Embedded Signup, en coexistence avec son application WhatsApp Business).
 * Ce connecteur fait ce qu'on lui demande : la décision d'envoyer (garde-fou) se prend avant, dans `src/db/demandes.ts`.
 * Doc : https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users
 */
import { REGLAGES_WHATSAPP } from "@/domaine/whatsapp/regles";

export class ErreurWhatsApp extends Error {}

type Options = { version: string; appel?: typeof fetch };

async function graphe<T>(chemin: string, init: RequestInit & { jeton?: string }, { version, appel = fetch }: Options): Promise<T> {
  const { jeton, ...reste } = init;
  let r: Response;
  try {
    r = await appel(`https://graph.facebook.com/${version}/${chemin}`, {
      ...reste,
      headers: { ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...(reste.body ? { "Content-Type": "application/json" } : {}) },
      signal: AbortSignal.timeout(REGLAGES_WHATSAPP.delaiMs),
    });
  } catch {
    throw new ErreurWhatsApp("WhatsApp n'a pas répondu à temps.");
  }
  const corps = (await r.json().catch(() => ({}))) as T & { error?: { message?: string } };
  if (!r.ok) throw new ErreurWhatsApp(`WhatsApp a refusé (${r.status}${corps.error?.message ? ` : ${corps.error.message}` : ""}).`);
  return corps;
}

/** Fin de l'inscription intégrée : le code reçu dans le navigateur devient le jeton d'accès au WhatsApp de la cave. */
export async function echangerCode(p: { code: string; appId: string; secretApp: string }, o: Options): Promise<string> {
  const q = new URLSearchParams({ client_id: p.appId, client_secret: p.secretApp, code: p.code });
  const r = await graphe<{ access_token?: string }>(`oauth/access_token?${q}`, { method: "GET" }, o);
  if (!r.access_token) throw new ErreurWhatsApp("Meta n'a pas rendu de jeton.");
  return r.access_token;
}

export type NumeroWhatsApp = { id: string; numero: string; nom: string };

/** Les numéros du compte WhatsApp de la cave (en coexistence, un seul : celui de son application). */
export async function numerosDuCompte(waba: string, jeton: string, o: Options): Promise<NumeroWhatsApp[]> {
  const r = await graphe<{ data?: { id: string; display_phone_number?: string; verified_name?: string }[] }>(
    `${encodeURIComponent(waba)}/phone_numbers?fields=id,display_phone_number,verified_name`,
    { method: "GET", jeton },
    o,
  );
  return (r.data ?? []).map((n) => ({ id: n.id, numero: n.display_phone_number ?? "", nom: n.verified_name ?? "" }));
}

/** Abonne l'application EnCave aux messages du compte : sans ça, le webhook ne reçoit rien. */
export async function abonnerApplication(waba: string, jeton: string, o: Options): Promise<void> {
  await graphe(`${encodeURIComponent(waba)}/subscribed_apps`, { method: "POST", jeton }, o);
}

/** Une réponse libre, du numéro de la cave vers le visiteur (dans les 24 heures qui suivent son message). */
export async function envoyerTexte(p: { numeroId: string; jeton: string; a: string; texte: string }, o: Options): Promise<{ id: string | null }> {
  const r = await graphe<{ messages?: { id: string }[] }>(
    `${encodeURIComponent(p.numeroId)}/messages`,
    {
      method: "POST",
      jeton: p.jeton,
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: p.a.replace(/^\+/, ""), type: "text", text: { preview_url: true, body: p.texte } }),
    },
    o,
  );
  return { id: r.messages?.[0]?.id ?? null };
}

/** Un message vocal : l'adresse du fichier chez Meta, puis le fichier lui-même (même jeton). */
export async function telechargerAudio(mediaId: string, jeton: string, o: Options): Promise<{ audio: Blob; format: string } | null> {
  const m = await graphe<{ url?: string; mime_type?: string; file_size?: number }>(encodeURIComponent(mediaId), { method: "GET", jeton }, o);
  if (!m.url || (m.file_size ?? 0) > REGLAGES_WHATSAPP.audioMaxOctets) return null;
  let r: Response;
  try {
    r = await (o.appel ?? fetch)(m.url, { headers: { Authorization: `Bearer ${jeton}` }, signal: AbortSignal.timeout(REGLAGES_WHATSAPP.delaiMs) });
  } catch {
    throw new ErreurWhatsApp("Le message vocal n'a pas pu être téléchargé.");
  }
  if (!r.ok) throw new ErreurWhatsApp(`Le message vocal n'a pas pu être téléchargé (${r.status}).`);
  // « audio/ogg; codecs=opus » → « ogg ».
  const format = (m.mime_type ?? "audio/ogg").split(";")[0].split("/")[1] ?? "ogg";
  return { audio: await r.blob(), format };
}
