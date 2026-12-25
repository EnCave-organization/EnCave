/**
 * E6.1 — Ce que le webhook de Meta apporte (D-113) : un message d'un visiteur devient une demande, comme un
 * e-mail ; un message vocal est d'abord transcrit ; un message que la cave a écrit depuis son téléphone
 * range ses demandes à traiter. Les appels lents (Meta, IA) se font hors transaction (D-057).
 */
import type { Analyseur } from "@/domaine/demandes/analyse";
import type { MessageEntrant, EchoCave, ConfigWhatsApp } from "@/domaine/whatsapp/regles";
import { telechargerAudio } from "@/connecteurs/whatsapp/client";
import type { Base } from "./client";
import { expedierReponses, recevoirDemande } from "./demandes";
import { caveDuNumero, dejaRecu, lireJetonWhatsApp, noterReponseDuTelephone } from "./whatsapp";

export type Transcrire = (audio: Blob, format: string) => Promise<string>;

export type Dependances = {
  config: ConfigWhatsApp;
  analyseur: Analyseur;
  transcrire: Transcrire;
  telecharger?: typeof telechargerAudio;
  envoyer?: (caveId: string) => Promise<unknown>;
  b?: Base;
};

/** Le texte d'un message vocal, ou une note pour la cave si on ne peut pas le lire. */
async function texteDuVocal(m: MessageEntrant, cave: { id: string; assistantActif: boolean }, d: Dependances): Promise<string> {
  if (!cave.assistantActif) return "🎤 Message vocal non transcrit. Écoute-le dans WhatsApp.";
  const jeton = await lireJetonWhatsApp(cave.id, d.config.cle, d.b);
  try {
    const f = jeton ? await (d.telecharger ?? telechargerAudio)(m.audio!, jeton, { version: d.config.versionApi }) : null;
    const t = f ? (await d.transcrire(f.audio, f.format)).trim() : "";
    if (t) return `🎤 ${t}`;
  } catch (e) {
    console.error("WhatsApp : message vocal illisible.", e instanceof Error ? e.message : e);
  }
  return "🎤 Message vocal (pas pu être transcrit : écoute-le dans WhatsApp).";
}

export async function traiterMessages(messages: MessageEntrant[], echos: EchoCave[], d: Dependances): Promise<{ recues: number }> {
  let recues = 0;
  for (const m of messages) {
    const cave = await caveDuNumero(m.numeroId, d.b);
    if (cave?.validation !== "validee" || (await dejaRecu(cave.id, m.id, d.b))) continue;
    const texte = m.audio ? await texteDuVocal(m, cave, d) : m.texte;
    const r = await recevoirDemande(
      cave,
      { canal: "whatsapp", expediteurNom: m.nom, expediteurContact: m.de, sujet: "", texte, idExterne: m.id },
      { analyseur: d.analyseur, source: "recue", maintenant: m.recuLe, b: d.b },
    );
    if (r.ignoree) continue;
    recues++;
    if (r.envoiAuto) await (d.envoyer ?? ((id: string) => expedierReponses(id, { configWa: d.config, b: d.b })))(cave.id);
  }
  for (const e of echos) {
    const cave = await caveDuNumero(e.numeroId, d.b);
    if (cave?.validation === "validee") await noterReponseDuTelephone(cave.id, e.a, d.b);
  }
  return { recues };
}
