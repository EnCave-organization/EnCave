/**
 * E6.7 et E6.8 — Une question de la cave, de la phrase à la réponse (D-143) : l'IA cherche avec les outils autant de fois
 * qu'il le faut (dans une limite), puis répond. Elle ne peut rien écrire.
 */
import { dialogueurOpenRouter, type Dialogueur } from "@/connecteurs/openrouter/assistant";
import { ErreurIA, type MessageConversation } from "@/connecteurs/openrouter/client";
import { offresPourAssistant } from "@/db/demandes";
import type { Cave } from "@/db/offres";
import { consignesConversation, enMessages, nettoyerReponse, outilsPour, REGLAGES_CONVERSATION, TEXTES_ASSISTANT, type Historique } from "@/domaine/assistant/conversation";
import { dateLocale, heureLocale } from "@/domaine/calendrier/heure";
import type { Role } from "@/domaine/connexion/regles";
import { executerOutil, type Atelier } from "./outils";
import type { ReponseAssistant } from "./types";

export const enErreur = (texte: string): ReponseAssistant => ({ texte, cartes: [], liens: [], erreur: true });

export async function repondre(
  cave: Cave,
  qui: { role: Role; nom: string },
  historique: Historique,
  phrase: string,
  { maintenant = new Date(), dialoguer = dialogueurOpenRouter }: { maintenant?: Date; dialoguer?: Dialogueur } = {},
): Promise<ReponseAssistant> {
  const propre = phrase.trim().slice(0, REGLAGES_CONVERSATION.longueurMaxPhrase);
  if (!propre) return enErreur("Écris-moi ta question, ou touche Parler.");
  const conversation = enMessages(historique, propre);
  const offres = await offresPourAssistant(cave.id);
  const a: Atelier = { cave, role: qui.role, maintenant, cartes: [], liens: [], lus: conversation.filter((m) => m.role === "user").map((m) => m.content), fichesEnAttente: historique.flatMap((h) => h.fiche ?? []), offres };
  const consignes = consignesConversation({
    cave: cave.nom,
    prenom: qui.nom.split(" ")[0],
    role: qui.role,
    aujourdhui: dateLocale(maintenant),
    heure: heureLocale(maintenant),
    horizonJours: cave.horizonJours,
    offres,
  });
  const messages: MessageConversation[] = [{ role: "system", content: consignes }, ...conversation];
  const outils = outilsPour(qui.role);
  const fin = Date.now() + REGLAGES_CONVERSATION.delaiMs;
  try {
    for (let appel = 1; appel <= REGLAGES_CONVERSATION.appelsMax; appel++) {
      const recu = await dialoguer({ messages, outils, sansOutil: appel === REGLAGES_CONVERSATION.appelsMax, delaiMs: Math.max(1, fin - Date.now()) });
      if (!recu.tool_calls?.length) {
        const texte = nettoyerReponse(recu.content ?? "");
        return texte ? { texte, cartes: a.cartes, liens: a.liens } : enErreur(TEXTES_ASSISTANT.panne);
      }
      messages.push(recu);
      // L'un après l'autre : l'ordre des fiches reste celui de la demande.
      for (const t of recu.tool_calls) messages.push({ role: "tool", tool_call_id: t.id, content: await executerOutil(a, t.function.name, t.function.arguments) });
    }
  } catch (e) {
    if (!(e instanceof ErreurIA)) throw e;
  }
  return enErreur(TEXTES_ASSISTANT.panne);
}
