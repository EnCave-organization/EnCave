/**
 * E1.7 — L'IA propose l'allemand et l'anglais à partir du français ; la cave relit.
 * Les consignes ci-dessous sont des règles métier : elles disent comment une cave
 * valaisanne parle à ses visiteurs.
 */
import { z } from "zod";
import { LIBELLES_LANGUE, type Langue } from "./choix";
import { LIEU_MAX, OPTION_MAX } from "./saisie";

/** Le lieu de rendez-vous voyage avec le reste : « À la cave » devient « Im Weinkeller », l'adresse ne bouge pas. */
export type TexteATraduire = { titre: string; description: string; lieu: string; options: string[] };
export type Traducteur = (
  texte: TexteATraduire,
  vers: Langue,
) => Promise<TexteATraduire>;

/** La proposition n'a pas pu être faite ; le message est montré tel quel à la cave. */
export class TraductionImpossible extends Error {}

/** Il faut un titre en français pour proposer une autre langue. */
export const MESSAGE_SANS_TITRE =
  "Écris d'abord le titre en français : l'IA traduit à partir de lui.";

/** Réglages de l'appel (D-129 : Mistral 5 Flash, à l'essai, pour traduire et remplir une offre dictée, via OpenRouter). */
export const REGLAGES_TRADUCTION = {
  /** Modèle OpenRouter ; la variable OPENROUTER_MODELE_TRADUCTION le remplace sans changer le code. */
  modele: "mistralai/mistral-5-flash",
  /** Au-delà, la cave voit « L'IA n'a pas répondu à temps » et rien n'est écrit. */
  delaiMs: 30_000,
} as const;

/** Les mêmes limites que la saisie d'une offre (`saisie.ts`). */
const LONGUEURS = { titre: 120, description: 2000, lieu: LIEU_MAX, option: OPTION_MAX } as const;

const PRECISIONS: Partial<Record<Langue, string>> = {
  de: "Écris en allemand standard de Suisse : « ss » à la place de « ß ». Vouvoie le visiteur (Sie). La cave, l'entreprise du vigneron : « Weinkellerei » ou « Weingut ». Le lieu où l'on goûte (« à la cave », « au carnotzet », « au caveau ») : « Weinkeller ». Jamais « Keller » seul.",
  en: "Écris en anglais britannique, simple et chaleureux. La cave, l'entreprise du vigneron : « winery ». Le lieu où l'on goûte (« à la cave », « au carnotzet », « au caveau ») : « wine cellar ».",
};

export function consignesTraduction(vers: Langue): string {
  return [
    `Tu traduis la fiche d'une offre d'une cave du Valais (Suisse), du français vers l'${LIBELLES_LANGUE[vers].toLowerCase()}.`,
    "Garde le ton, la longueur et le sens. N'ajoute rien, n'invente rien.",
    "Ne traduis pas les noms de cépages, de vins, de lieux ni de la cave (Petite Arvine, Cornalin, Humagne, Fully…).",
    "Le lieu de rendez-vous : traduis les mots (« À la cave » → la même idée dans la langue), garde l'adresse telle quelle (rue, numéro, NPA, localité). Lieu vide : réponds vide.",
    "Les options (ce que le visiteur ajoute : planchette, bouteille…) : traduis chaque nom, dans le même ordre, autant de noms qu'en français. Aucune option : réponds une liste vide.",
    "Les prix restent en CHF.",
    `Le titre tient en ${LONGUEURS.titre} caractères, la description en ${LONGUEURS.description}.`,
    PRECISIONS[vers] ?? "",
    "Réponds seulement avec le titre, la description, le lieu et les options traduits.",
  ]
    .filter(Boolean)
    .join("\n");
}

export const schemaTraduction = z.object({
  titre: z.string().trim().min(1).max(LONGUEURS.titre),
  description: z.string().trim().max(LONGUEURS.description),
  lieu: z.string().trim().max(LONGUEURS.lieu).default(""),
  options: z.array(z.string().trim().max(LONGUEURS.option)).default([]),
});

/** Le schéma JSON demandé à l'IA (le même que `schemaTraduction`). */
export const SCHEMA_JSON_TRADUCTION = {
  type: "object",
  properties: { titre: { type: "string" }, description: { type: "string" }, lieu: { type: "string" }, options: { type: "array", items: { type: "string" } } },
  required: ["titre", "description", "lieu", "options"],
  additionalProperties: false,
} as const;
