/**
 * Brevo : les e-mails d'EnCave (D-040, docs/technique/architecture.md). Données dans l'UE.
 * Ce connecteur envoie ce qu'on lui donne : la décision d'envoyer (garde-fou D-064)
 * se prend avant, dans `src/db/notifications.ts`. Doc : https://developers.brevo.com/reference/send-transac-email
 */
import { DELAI_ENVOI_MS } from "@/domaine/notifications/choix";

const ADRESSE = "https://api.brevo.com/v3/smtp/email";

export class ErreurEnvoi extends Error {}

export type Contact = { nom: string; email: string };

export type Email = {
  /** L'adresse d'envoi d'EnCave, affichée au nom de la cave (règle E4). */
  de: Contact;
  a: Contact;
  /** Le visiteur répond directement à la cave. */
  repondreA?: Contact | null;
  sujet: string;
  html: string;
  texte: string;
  pieces?: { nom: string; contenu: string }[];
};

export async function envoyerEmail(e: Email, { cle, appel = fetch }: { cle: string; appel?: typeof fetch }): Promise<{ id: string | null }> {
  let reponse: Response;
  try {
    reponse = await appel(ADRESSE, {
      method: "POST",
      headers: { "api-key": cle, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        sender: { name: e.de.nom, email: e.de.email },
        to: [{ name: e.a.nom || e.a.email, email: e.a.email }],
        ...(e.repondreA ? { replyTo: { name: e.repondreA.nom, email: e.repondreA.email } } : {}),
        subject: e.sujet,
        ...(e.html && { htmlContent: e.html }),
        textContent: e.texte,
        ...(e.pieces?.length ? { attachment: e.pieces.map((p) => ({ name: p.nom, content: Buffer.from(p.contenu, "utf8").toString("base64") })) } : {}),
      }),
      signal: AbortSignal.timeout(DELAI_ENVOI_MS),
    });
  } catch {
    throw new ErreurEnvoi("Le service d'e-mail n'a pas répondu à temps.");
  }
  if (!reponse.ok) throw new ErreurEnvoi(`Le service d'e-mail a refusé l'envoi (${reponse.status}).`);
  const corps = (await reponse.json().catch(() => ({}))) as { messageId?: string };
  return { id: corps.messageId ?? null };
}
