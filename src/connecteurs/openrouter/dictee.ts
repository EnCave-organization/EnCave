import { demanderJson, ErreurIA, transcrire } from "./client";
import {
  consignesRemplissage,
  DicteeImpossible,
  REGLAGES_DICTEE,
  SCHEMA_JSON_DICTEE,
  schemaExtraitDictee,
  VOCABULAIRE_CAVE,
  type Remplisseur,
  type Transcripteur,
} from "@/domaine/offres/dictee";

const enDictee = (e: unknown) => (e instanceof ErreurIA ? new DicteeImpossible(e.message) : e);

/** Voxtral (Mistral) via OpenRouter. */
export const transcripteurOpenRouter: Transcripteur = async (audio, format) => {
  try {
    return await transcrire({
      modele: process.env.OPENROUTER_MODELE_TRANSCRIPTION || REGLAGES_DICTEE.modeleTranscription,
      audio,
      format,
      langue: REGLAGES_DICTEE.langue,
      motsCles: VOCABULAIRE_CAVE,
      delaiMs: REGLAGES_DICTEE.delaiMs,
    });
  } catch (e) {
    throw enDictee(e);
  }
};

/** E6.1 — Le message vocal d'un visiteur sur WhatsApp (D-113) : sa langue n'est pas connue d'avance. */
export const transcripteurVisiteur: Transcripteur = async (audio, format) =>
  transcrire({
    modele: process.env.OPENROUTER_MODELE_TRANSCRIPTION || REGLAGES_DICTEE.modeleTranscription,
    audio,
    format,
    langue: "",
    motsCles: VOCABULAIRE_CAVE,
    delaiMs: REGLAGES_DICTEE.delaiMs,
  });

/** Le modèle de texte, via OpenRouter : de la transcription aux champs de la fiche. */
export const remplisseurOpenRouter: Remplisseur = async (transcription) => {
  let brut: unknown;
  try {
    brut = await demanderJson<unknown>({
      modele: process.env.OPENROUTER_MODELE_DICTEE || REGLAGES_DICTEE.modeleRemplissage,
      delaiMs: REGLAGES_DICTEE.delaiMs,
      nomSchema: "offre_dictee",
      schema: SCHEMA_JSON_DICTEE,
      messages: [
        { role: "system", content: consignesRemplissage() },
        { role: "user", content: transcription },
      ],
    });
  } catch (e) {
    throw enDictee(e);
  }
  const lu = schemaExtraitDictee.safeParse(brut);
  if (!lu.success) throw new DicteeImpossible("La réponse de l'IA est incomplète.");
  return lu.data;
};
