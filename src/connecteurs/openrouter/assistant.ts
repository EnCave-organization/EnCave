/**
 * E6 — L'assistant passe par OpenRouter (D-042), avec le modèle de la traduction (D-059).
 * Chaque réponse de l'IA est relue par un schéma : une réponse incomplète ne s'écrit jamais.
 */
import { demanderJson, ErreurIA } from "./client";
import { AnalyseImpossible, consignesAnalyse, SCHEMA_JSON_ANALYSE, schemaAnalyse, type Analyseur } from "@/domaine/demandes/analyse";
import { REGLAGES_ASSISTANT } from "@/domaine/demandes/choix";
import { consignesTraductionReponse, SCHEMA_JSON_TRADUCTION_REPONSE, schemaTraductionReponse, TraductionReponseImpossible, type TraducteurReponse } from "@/domaine/demandes/traduction";
import { consignesIntention, IntentionImpossible, SCHEMA_JSON_INTENTION, schemaIntention, type Interpreteur } from "@/domaine/assistant/intention";

const modele = () => process.env.OPENROUTER_MODELE_ASSISTANT || REGLAGES_ASSISTANT.modele;

async function appeler<T>(nomSchema: string, schema: object, systeme: string, contenu: string, Erreur: new (m: string) => Error, lire: (x: unknown) => { success: true; data: T } | { success: false }): Promise<T> {
  let brut: unknown;
  try {
    brut = await demanderJson<unknown>({ modele: modele(), delaiMs: REGLAGES_ASSISTANT.delaiMs, nomSchema, schema, messages: [{ role: "system", content: systeme }, { role: "user", content: contenu }] });
  } catch (e) {
    throw e instanceof ErreurIA ? new Erreur(e.message) : e;
  }
  const lu = lire(brut);
  if (!lu.success) {
    console.error(`OpenRouter : réponse hors schéma (${nomSchema}).`);
    throw new Erreur("La réponse de l'IA est incomplète.");
  }
  return lu.data;
}

/** E6.2 et E6.3 — Lire un message entrant. */
export const analyseurOpenRouter: Analyseur = (m, ctx) =>
  appeler("demande", SCHEMA_JSON_ANALYSE, consignesAnalyse(ctx), JSON.stringify({ expediteur: m.expediteur, sujet: m.sujet, message: m.texte }), AnalyseImpossible, (x) => schemaAnalyse.safeParse(x));

/** Traduire la réponse écrite par la cave. */
export const traducteurReponseOpenRouter: TraducteurReponse = async (texte, vers) =>
  (await appeler("traduction_reponse", SCHEMA_JSON_TRADUCTION_REPONSE, consignesTraductionReponse(vers), texte, TraductionReponseImpossible, (x) => schemaTraductionReponse.safeParse(x))).texte;

/** E6.7 et E6.8 — Comprendre la phrase du vigneron. */
export const interpreteurOpenRouter: Interpreteur = (phrase, ctx) =>
  appeler("intention", SCHEMA_JSON_INTENTION, consignesIntention(ctx), phrase, IntentionImpossible, (x) => schemaIntention.safeParse(x));
