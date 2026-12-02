import { demanderJson, ErreurIA } from "./client";
import {
  consignesTraduction,
  REGLAGES_TRADUCTION,
  SCHEMA_JSON_TRADUCTION,
  schemaTraduction,
  TraductionImpossible,
  type Traducteur,
} from "@/domaine/offres/traduction";

/** Le traducteur réel, branché sur OpenRouter. Les tests en utilisent un faux. */
export const traducteurOpenRouter: Traducteur = async (texte, vers) => {
  let brut: unknown;
  try {
    brut = await demanderJson<unknown>({
      modele:
        process.env.OPENROUTER_MODELE_TRADUCTION || REGLAGES_TRADUCTION.modele,
      delaiMs: REGLAGES_TRADUCTION.delaiMs,
      nomSchema: "traduction",
      schema: SCHEMA_JSON_TRADUCTION,
      messages: [
        { role: "system", content: consignesTraduction(vers) },
        { role: "user", content: JSON.stringify(texte) },
      ],
    });
  } catch (e) {
    throw e instanceof ErreurIA ? new TraductionImpossible(e.message) : e;
  }
  const lu = schemaTraduction.safeParse(brut);
  if (!lu.success)
    throw new TraductionImpossible("La réponse de l'IA est incomplète.");
  return lu.data;
};
