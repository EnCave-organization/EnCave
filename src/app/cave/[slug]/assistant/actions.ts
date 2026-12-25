"use server";
/**
 * E6.7 et E6.8 — L'assistant du vigneron, à l'écrit ou à la voix.
 * Comprendre et répondre n'écrit rien ; inscrire et bloquer ne se font qu'au geste du vigneron, droits vérifiés (D-075).
 */
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { envoyerBientot } from "@/app/envois";
import { transcripteurOpenRouter } from "@/connecteurs/openrouter/dictee";
import { bloquerCreneau, SaisieCalendrierRefusee } from "@/db/calendrier";
import { creerReservation, SaisieReservationRefusee } from "@/db/reservations";
import { DicteeImpossible, formatAudio, verifierEnregistrement } from "@/domaine/offres/dictee";
import { LANGUES, LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { schemaIntention } from "@/domaine/assistant/intention";
import { estDateLocale } from "@/domaine/calendrier/heure";
import { preparerInscription, repondre } from "./repondre";
import type { CarteBloquer, CarteInscrire, ReponseAssistant } from "./types";

/** 8.6 — Plusieurs offres au même créneau : le vigneron a choisi, on reprend la fiche là où elle s'était arrêtée. */
export async function choisirOffre(slug: string, brouillon: unknown, offreId: string): Promise<ReponseAssistant> {
  const c = await exigerAccesAction(slug, "gerer_reservations");
  const lu = schemaIntention.safeParse(brouillon);
  if (!lu.success || !lu.data.date || !estDateLocale(lu.data.date)) return { type: "erreur", texte: "Je ne retrouve plus la demande. Redis la phrase en entier." };
  return preparerInscription(c, { ...lu.data, offreId: String(offreId) }, lu.data.date);
}

export async function demander(slug: string, phrase: string): Promise<ReponseAssistant> {
  const c = await exigerAccesAction(slug, "assistant");
  return repondre(c, c.acces.role, String(phrase ?? ""));
}

/** Le message vocal : transcrit (Voxtral), puis lu comme une phrase écrite. */
export async function dicter(slug: string, fd: FormData): Promise<{ phrase?: string; reponse: ReponseAssistant }> {
  const c = await exigerAccesAction(slug, "assistant");
  const audio = fd.get("audio");
  if (!(audio instanceof Blob)) return { reponse: { type: "erreur", texte: "Enregistre un message d'abord." } };
  const refus = verifierEnregistrement({ type: audio.type, taille: audio.size });
  if (refus) return { reponse: { type: "erreur", texte: refus } };
  let phrase: string;
  try {
    phrase = (await transcripteurOpenRouter(audio, formatAudio(audio.type)!)).trim();
  } catch (e) {
    if (!(e instanceof DicteeImpossible)) throw e;
    return { reponse: { type: "erreur", texte: "Je n'ai pas pu écouter le message. Réessaie, ou écris ta question." } };
  }
  if (!phrase) return { reponse: { type: "erreur", texte: "Je n'ai rien entendu. Réessaie plus près du téléphone." } };
  return { phrase, reponse: await repondre(c, c.acces.role, phrase) };
}

/** `forcer` : « Inscrire quand même », au-delà des places (même règle que la saisie au bureau ; le visiteur ne peut jamais). */
export async function inscrire(slug: string, carte: CarteInscrire, forcer = false): Promise<{ id?: string; erreur?: string }> {
  const c = await exigerAccesAction(slug, "gerer_reservations");
  try {
    const { id } = await creerReservation(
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
      },
      new Date(),
    );
    envoyerBientot(c.id);
    revalidatePath(`/cave/${slug}`, "layout");
    return { id };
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
