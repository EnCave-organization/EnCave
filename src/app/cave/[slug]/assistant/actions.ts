"use server";
/**
 * E6.7 et E6.8 — L'assistant de la cave, à l'écrit ou à la voix.
 * Comprendre et répondre n'écrit rien ; inscrire et bloquer ne se font qu'au geste du vigneron, droits vérifiés (D-075).
 */
import { revalidatePath } from "next/cache";
import { exigerAccesAction, type CaveConnectee } from "@/app/acces";
import { envoyerBientot } from "@/app/envois";
import { transcripteurOpenRouter } from "@/connecteurs/openrouter/dictee";
import { bloquerCreneau, SaisieCalendrierRefusee } from "@/db/calendrier";
import { noterQuestion } from "@/db/demandes";
import { compterIp, noterIp } from "@/db/limites";
import { creerReservation, SaisieReservationRefusee } from "@/db/reservations";
import { DicteeImpossible, formatAudio, verifierEnregistrement } from "@/domaine/offres/dictee";
import { LANGUES, LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { REGLAGES_CONVERSATION, schemaHistorique, TEXTES_ASSISTANT, type Historique } from "@/domaine/assistant/conversation";
import { enErreur, repondre } from "./repondre";
import type { CarteBloquer, CarteInscrire, ReponseAssistant } from "./types";

/** Compte la question de la cave ; au-delà de la limite de l'heure, le refus à lui dire. */
async function compterQuestion(caveId: string): Promise<ReponseAssistant | null> {
  const maintenant = new Date();
  if ((await compterIp("assistant", caveId, new Date(maintenant.getTime() - 3_600_000))) >= REGLAGES_CONVERSATION.questionsParHeure) return enErreur(TEXTES_ASSISTANT.trop);
  await noterIp("assistant", caveId, maintenant);
  return null;
}

async function poser(c: CaveConnectee, historique: unknown, phrase: string, voix: boolean): Promise<ReponseAssistant> {
  const lu = schemaHistorique.safeParse(historique);
  // Comptée pendant que l'IA répond : la cave n'attend pas.
  const [reponse] = await Promise.all([repondre(c, c.acces, lu.success ? lu.data : [], phrase), phrase.trim() && noterQuestion(c.id, voix)]);
  return reponse;
}

export async function demander(slug: string, historique: Historique, phrase: string): Promise<ReponseAssistant> {
  const c = await exigerAccesAction(slug, "assistant");
  return (await compterQuestion(c.id)) ?? poser(c, historique, String(phrase ?? ""), false);
}

/** Le message vocal : transcrit (Voxtral), puis lu comme une phrase écrite. */
export async function dicter(slug: string, fd: FormData): Promise<{ phrase?: string; reponse: ReponseAssistant }> {
  const c = await exigerAccesAction(slug, "assistant");
  const audio = fd.get("audio");
  if (!(audio instanceof Blob)) return { reponse: enErreur("Enregistre un message d'abord.") };
  const refus = verifierEnregistrement({ type: audio.type, taille: audio.size });
  if (refus) return { reponse: enErreur(refus) };
  // Avant la transcription : elle aussi se paie.
  const trop = await compterQuestion(c.id);
  if (trop) return { reponse: trop };
  let phrase: string;
  try {
    phrase = (await transcripteurOpenRouter(audio, formatAudio(audio.type)!)).trim();
  } catch (e) {
    if (!(e instanceof DicteeImpossible)) throw e;
    return { reponse: enErreur("Je n'ai pas pu écouter le message. Réessaie, ou écris ta question.") };
  }
  if (!phrase) return { reponse: enErreur("Je n'ai rien entendu. Réessaie plus près du téléphone.") };
  let historique: unknown = [];
  try {
    historique = JSON.parse(String(fd.get("historique") ?? "[]"));
  } catch {
    // Illisible : il répond sans la mémoire de la conversation.
  }
  return { phrase, reponse: await poser(c, historique, phrase, true) };
}

/** `forcer` : « Inscrire quand même », au-delà des places (même règle que la saisie au bureau ; le visiteur ne peut jamais). */
export async function inscrire(slug: string, carte: CarteInscrire, forcer = false): Promise<{ id?: string; nomFiche?: string; erreur?: string }> {
  const c = await exigerAccesAction(slug, "gerer_reservations");
  try {
    const { id, nomFiche } = await creerReservation(
      c,
      {
        offreId: carte.offreId,
        date: carte.date,
        heure: carte.heure,
        adultes: Math.max(0, Math.floor(carte.adultes)),
        enfants: Math.max(0, Math.floor(carte.enfants)),
        nom: carte.nom,
        contact: carte.contact,
        langue: (LANGUES as readonly string[]).includes(carte.langue) ? carte.langue : LANGUE_DE_SAISIE,
        canal: "telephone",
        remarques: `${carte.remarques ? `${carte.remarques} · ` : ""}Dictée à l'assistant.`.slice(0, 1000),
        options: [],
        forcer: forcer === true ? "capacite" : false,
        marque: "assistant",
      },
      new Date(),
    );
    envoyerBientot(c.id);
    revalidatePath(`/cave/${slug}`, "layout");
    return { id, nomFiche };
  } catch (e) {
    if (e instanceof SaisieReservationRefusee || e instanceof SaisieCalendrierRefusee) return { erreur: e.message };
    throw e;
  }
}

export async function bloquer(slug: string, carte: CarteBloquer): Promise<{ erreur?: string }> {
  const c = await exigerAccesAction(slug, "gerer_reservations");
  try {
    await bloquerCreneau(c.id, carte.offreId, carte.date, carte.heure, "Bloqué par l'assistant, à ta demande", new Date());
    revalidatePath(`/cave/${slug}`, "layout");
    return {};
  } catch (e) {
    if (e instanceof SaisieCalendrierRefusee) return { erreur: e.message };
    throw e;
  }
}
