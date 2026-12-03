/**
 * E6.2 et E6.3 — Ce que l'IA lit dans un message entrant : est-ce une demande, pour quand, combien, dans quelle langue.
 * L'IA ne décide de rien : `decider` (regles.ts) vérifie tout dans EnCave et choisit la suite.
 */
import { choixOuNul, ouNul, texteOuNul } from "@/domaine/schema-ia";
import { z } from "zod";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { CATEGORIES } from "./choix";

export const schemaAnalyse = z.object({
  categorie: z.enum(CATEGORIES),
  langue: z.enum(LANGUES).nullable(),
  /** Le nom du visiteur, s'il signe ou se présente. */
  nom: z.string().nullable(),
  /** L'offre visée, parmi celles données ; vide si on ne peut pas savoir. */
  offreId: z.string().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  heure: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  adultes: z.number().int().min(0).max(500).nullable(),
  enfants: z.number().int().min(0).max(500).nullable(),
  /** Les demandes particulières (régime, anniversaire, accès), en français. */
  remarques: z.string(),
  /** Le message en français, pour la cave (« Lire en français »). Vide si le message est déjà en français. */
  enFrancais: z.string(),
  /** Ce qui reste incertain, en français, une phrase par doute (« La date peut être le 12 ou le 19 »). */
  doutes: z.array(z.string()),
});
export type Analyse = z.infer<typeof schemaAnalyse>;

const texteOuVide = texteOuNul;
const entierOuVide = ouNul({ type: "integer" });

/** Le même schéma pour le mode « sortie structurée » d'OpenRouter (strict : tout est requis). */
export const SCHEMA_JSON_ANALYSE = {
  type: "object",
  additionalProperties: false,
  required: ["categorie", "langue", "nom", "offreId", "date", "heure", "adultes", "enfants", "remarques", "enFrancais", "doutes"],
  properties: {
    categorie: { type: "string", enum: [...CATEGORIES] },
    langue: choixOuNul(LANGUES),
    nom: texteOuVide,
    offreId: texteOuVide,
    date: texteOuVide,
    heure: texteOuVide,
    adultes: entierOuVide,
    enfants: entierOuVide,
    remarques: { type: "string" },
    enFrancais: { type: "string" },
    doutes: { type: "array", items: { type: "string" } },
  },
} as const;

export type ContexteAnalyse = {
  caveNom: string;
  /** Aujourd'hui en Suisse, avec son jour (« mardi 2026-12-08 ») : les dates relatives en partent. */
  aujourdhui: string;
  offres: { id: string; titre: string; type: string; personnesMax: number }[];
};

/** Un message entrant à lire. */
export type MessageEntrant = { sujet: string; texte: string; expediteur: string };

export type Analyseur = (m: MessageEntrant, ctx: ContexteAnalyse) => Promise<Analyse>;

export class AnalyseImpossible extends Error {}

export function consignesAnalyse(ctx: ContexteAnalyse): string {
  return [
    `Tu lis les messages reçus par « ${ctx.caveNom} », une cave à vin du Valais, en Suisse. Aujourd'hui, en Suisse : ${ctx.aujourdhui}.`,
    "Tu ne réponds pas au visiteur. Tu remplis seulement la fiche demandée, sans rien inventer.",
    "categorie : « reservation » pour une visite, une dégustation ou un événement à une date ; « groupe » au-delà de la capacité d'une offre ou pour un devis, une entreprise, un mariage ; « question » pour horaires, accès, prix sans date ; « reclamation », « presse », « autre » ; « hors_sujet » pour une publicité, une facture, une newsletter, un message sans rapport avec une visite.",
    "langue : celle du visiteur (fr, de ou en). Un message en suisse allemand est « de ». Une autre langue : la plus proche de ces trois, sinon null.",
    "offreId : l'identifiant exact d'une offre de la liste si le message la vise clairement, sinon null. Ne choisis jamais au hasard.",
    "date : AAAA-MM-JJ, calculée depuis aujourd'hui pour « samedi », « demain », « le 12 ». Un jour de la semaine sans date est le prochain à venir. Si deux dates sont possibles, mets null et explique dans doutes.",
    "heure : HH:MM sur 24 heures si le visiteur en donne une (« 15h » → 15:00, « 3pm » → 15:00), sinon null.",
    "adultes et enfants : seulement si le message les donne (« nous serons 6 » → adultes 6, enfants 0 ; « 2 adultes et 2 enfants »). Sinon null.",
    "remarques : en français, ce que la cave doit savoir (anniversaire, allergie, fauteuil roulant). Vide sinon.",
    "enFrancais : le message traduit fidèlement en français s'il n'est pas en français, sinon vide.",
    "doutes : en français, chaque point incertain. Vide si tout est clair.",
    `Offres de la cave : ${JSON.stringify(ctx.offres)}`,
  ].join("\n");
}

/** La langue retenue : celle lue par l'IA, sinon la langue de la cave. */
export function langueRetenue(a: Pick<Analyse, "langue">, parDefaut: Langue = "fr"): Langue {
  return a.langue ?? parDefaut;
}
