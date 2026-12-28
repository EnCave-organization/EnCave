/**
 * E6 — La cave écrit sa réponse en français ; l'IA la traduit dans la langue du visiteur,
 * et la cave voit le résultat avant l'envoi (maquette : « l'assistant traduit et te montre le résultat »).
 */
import { z } from "zod";
import { LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";

export type TraducteurReponse = (texte: string, vers: Langue) => Promise<string>;
export class TraductionReponseImpossible extends Error {}

export const schemaTraductionReponse = z.object({ texte: z.string().min(1) });
export const SCHEMA_JSON_TRADUCTION_REPONSE = {
  type: "object",
  additionalProperties: false,
  required: ["texte"],
  properties: { texte: { type: "string" } },
} as const;

export function consignesTraductionReponse(vers: Langue): string {
  return [
    `Traduis en ${LIBELLES_LANGUE[vers].toLowerCase()} la réponse d'une cave à vin du Valais à un visiteur.`,
    "Garde le sens exact : n'ajoute ni prix, ni date, ni promesse, ni formule qui n'est pas dans le texte.",
    "Garde les retours à la ligne, les nombres et les adresses tels quels. Écris les heures comme dans cette langue, sans les changer (« 15h » : « 15 Uhr » en allemand, « 3 pm » en anglais). Ton cordial et simple, vouvoiement.",
    "Rends seulement la traduction dans le champ « texte ».",
  ].join("\n");
}
