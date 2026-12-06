/**
 * E6.7 et E6.8 — Ce que le vigneron demande à l'assistant, à l'écrit ou à la voix :
 * « qui vient demain ? », « combien de places samedi ? », « ajoute 6 personnes samedi 15h, groupe Müller », « bloque mardi 10h ».
 * L'IA ne fait que comprendre la phrase ; la réponse vient des données d'EnCave, et rien ne s'écrit sans un geste du vigneron.
 */
import { choixOuNul, ouNul } from "@/domaine/schema-ia";
import { z } from "zod";
import { LANGUES } from "@/domaine/offres/choix";

export const INTENTIONS = ["qui_vient", "places", "inscrire", "bloquer", "inconnu"] as const;
export type TypeIntention = (typeof INTENTIONS)[number];

export const schemaIntention = z.object({
  intention: z.enum(INTENTIONS),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  heure: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  offreId: z.string().nullable(),
  adultes: z.number().int().min(0).max(500).nullable(),
  enfants: z.number().int().min(0).max(500).nullable(),
  nom: z.string().nullable(),
  contact: z.string().nullable(),
  langue: z.enum(LANGUES).nullable(),
  remarques: z.string(),
});
export type Intention = z.infer<typeof schemaIntention>;

const ouVide = (type: string) => ouNul({ type });

export const SCHEMA_JSON_INTENTION = {
  type: "object",
  additionalProperties: false,
  required: ["intention", "date", "heure", "offreId", "adultes", "enfants", "nom", "contact", "langue", "remarques"],
  properties: {
    intention: { type: "string", enum: [...INTENTIONS] },
    date: ouVide("string"),
    heure: ouVide("string"),
    offreId: ouVide("string"),
    adultes: ouVide("integer"),
    enfants: ouVide("integer"),
    nom: ouVide("string"),
    contact: ouVide("string"),
    langue: choixOuNul(LANGUES),
    remarques: { type: "string" },
  },
} as const;

export type ContexteIntention = { aujourdhui: string; offres: { id: string; titre: string }[] };
export type Interpreteur = (phrase: string, ctx: ContexteIntention) => Promise<Intention>;
export class IntentionImpossible extends Error {}

export function consignesIntention(ctx: ContexteIntention): string {
  return [
    `Tu aides un vigneron du Valais à gérer les réservations de sa cave. Aujourd'hui, en Suisse : ${ctx.aujourdhui}.`,
    "Tu ne réponds pas : tu remplis seulement la fiche, sans rien inventer.",
    "intention : « qui_vient » (qui vient, qui est inscrit, le programme d'un jour) ; « places » (combien de places, c'est libre, complet) ; « inscrire » (ajoute, inscris, réserve pour quelqu'un) ; « bloquer » (bloque, ferme un créneau) ; « inconnu » sinon.",
    "date : AAAA-MM-JJ calculée depuis aujourd'hui (« demain », « samedi » = le prochain samedi à venir). Sans date dite : aujourd'hui pour qui_vient et places, null sinon.",
    "heure : HH:MM sur 24 heures (« 15h » → 15:00), sinon null.",
    "offreId : l'identifiant exact d'une offre de la liste si la phrase la nomme, sinon null.",
    "adultes, enfants : les nombres dits (« 6 personnes » → adultes 6, enfants 0), sinon null.",
    "nom : le nom du visiteur ou du groupe, recopié exactement comme il est écrit ou dit, sans le corriger ni le remplacer par un nom connu (« groupe Müller » → « Groupe Müller »), sinon null. contact : téléphone ou e-mail dit, sinon null.",
    "langue : la langue du visiteur si elle est dite ou évidente (un nom n'est pas une langue), sinon null. remarques : le reste utile, sinon vide.",
    `Offres : ${JSON.stringify(ctx.offres)}`,
  ].join("\n");
}

/** Assez pour une phrase ou un message vocal court. */
export const LONGUEUR_MAX_PHRASE = 500;
