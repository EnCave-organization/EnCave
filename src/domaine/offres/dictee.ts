/**
 * E1.8 — Dicter une offre par message vocal : l'IA transcrit, puis remplit la fiche,
 * la cave relit et valide. L'offre dictée est toujours un brouillon.
 */
import { choixOuNul, ouNul } from "@/domaine/schema-ia";
import { z } from "zod";
import {
  DUREES_PROPOSEES,
  LANGUES,
  LIBELLES_MODE_PRIX,
  LIBELLES_TYPE,
  MODES_PRIX,
  TYPES_OFFRE,
  confirmationSansChoix,
  type ModePrix,
  type TypeOffre,
} from "./choix";
import { modeDisponibiliteParDefaut, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { horairesEnClair, verifierHoraire } from "@/domaine/calendrier/regles";
import type { Offre } from "./regles";
import { REGLAGES_TRADUCTION } from "./traduction";

export const REGLES_DICTEE = {
  /** Assez pour décrire une offre ; au-delà, mieux vaut remplir la fiche. */
  dureeMaxSecondes: 180,
  /** Débit demandé au navigateur : la voix reste claire et 3 minutes pèsent moins de 1 Mo. */
  debitAudioBitsParSeconde: 32_000,
  /** Trois minutes de voix compressée par le navigateur pèsent moins de 1,5 Mo ; limite des actions : 2 Mo. */
  poidsMaxOctets: 1_800_000,
  /** Type du fichier envoyé par le navigateur → format attendu par le service de transcription. */
  formats: {
    "audio/webm": "webm",
    "audio/ogg": "ogg",
    "audio/mp4": "m4a",
    "audio/x-m4a": "m4a",
    "audio/aac": "aac",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
  } as Record<string, string>,
} as const;

/** Réglages des deux appels (D-042, D-053). Les variables d'environnement les remplacent sans changer le code. */
export const REGLAGES_DICTEE = {
  /** Mistral Voxtral (D-040) : transcription seule. */
  modeleTranscription: "mistralai/voxtral-mini-transcribe-3-1",
  /** Le même modèle que la traduction pour remplir la fiche. */
  modeleRemplissage: REGLAGES_TRADUCTION.modele,
  langue: "fr",
  delaiMs: 60_000,
} as const;

/**
 * Le vocabulaire d'une cave du Valais, pour que la transcription écrive juste
 * les cépages, les vins et les lieux (« keyterms » du service de transcription).
 */
export const VOCABULAIRE_CAVE = [
  "Petite Arvine",
  "Amigne",
  "Humagne blanche",
  "Humagne rouge",
  "Cornalin",
  "Fendant",
  "Chasselas",
  "Johannisberg",
  "Heida",
  "Païen",
  "Malvoisie",
  "Muscat",
  "Rèze",
  "Lafnetscha",
  "Himbertscha",
  "Gwäss",
  "Syrah",
  "Pinot noir",
  "Gamay",
  "Gamaret",
  "Diolinoir",
  "Dôle",
  "Valais",
  // Les communes viticoles : sans elles, « Fully » s'écrit « Folly » (essai réel du 27.12.2026).
  "Martigny",
  "Fully",
  "Saillon",
  "Leytron",
  "Chamoson",
  "Ardon",
  "Vétroz",
  "Conthey",
  "Savièse",
  "Sion",
  "Saint-Léonard",
  "Sierre",
  "Salquenen",
  "Varone",
  "Loèche",
  "Viège",
  "raclette",
  "planchette",
  "caveau",
  "carnotzet",
] as const;

export type Transcripteur = (audio: Blob, format: string) => Promise<string>;
export type Remplisseur = (transcription: string) => Promise<ExtraitDictee>;

/** La dictée n'a pas pu aboutir ; le message est montré tel quel à la cave. */
export class DicteeImpossible extends Error {}

/** Pourquoi un enregistrement est refusé, ou `null`. */
export function verifierEnregistrement(audio: { type: string; taille: number }): string | null {
  if (audio.taille === 0) return "L'enregistrement est vide. Réessaie en parlant près du téléphone.";
  if (!formatAudio(audio.type)) return "Ce format audio n'est pas pris en charge. Enregistre depuis cette page.";
  if (audio.taille > REGLES_DICTEE.poidsMaxOctets) {
    return `Le message est trop long. Dicte l'essentiel en moins de ${REGLES_DICTEE.dureeMaxSecondes / 60} minutes.`;
  }
  return null;
}

/** « audio/webm;codecs=opus » → « webm ». */
export function formatAudio(type: string): string | null {
  return REGLES_DICTEE.formats[type.split(";")[0].trim().toLowerCase()] ?? null;
}

const nombre = z.number().nonnegative().nullable();
export const schemaExtraitDictee = z.object({
  type: z.enum(TYPES_OFFRE).nullable(),
  titre: z.string().nullable(),
  description: z.string().nullable(),
  modePrix: z.enum(MODES_PRIX).nullable(),
  prixFrancs: nombre,
  prixEnfantFrancs: nombre,
  dureeMinutes: nombre,
  personnesMin: nombre,
  personnesMax: nombre,
  lieu: z.string().nullable(),
  infosPratiques: z.string().nullable(),
  languesParlees: z.array(z.enum(LANGUES)),
  /** Les visites qui reviennent chaque semaine (1 = lundi). */
  horaires: z.array(z.object({ jour: z.number(), heure: z.string() })),
  options: z.array(z.object({ nom: z.string(), prixFrancs: z.number().nonnegative() })),
});
export type ExtraitDictee = z.infer<typeof schemaExtraitDictee>;

const nul = (type: string) => ouNul({ type });
/** Le schéma JSON demandé à l'IA (le même que `schemaExtraitDictee`). */
export const SCHEMA_JSON_DICTEE = {
  type: "object",
  properties: {
    type: choixOuNul(TYPES_OFFRE),
    titre: nul("string"),
    description: nul("string"),
    modePrix: choixOuNul(MODES_PRIX),
    prixFrancs: nul("number"),
    prixEnfantFrancs: nul("number"),
    dureeMinutes: nul("number"),
    personnesMin: nul("number"),
    personnesMax: nul("number"),
    lieu: nul("string"),
    infosPratiques: nul("string"),
    languesParlees: { type: "array", items: { type: "string", enum: [...LANGUES] } },
    horaires: {
      type: "array",
      items: {
        type: "object",
        properties: { jour: { type: "integer" }, heure: { type: "string" } },
        required: ["jour", "heure"],
        additionalProperties: false,
      },
    },
    options: {
      type: "array",
      items: {
        type: "object",
        properties: { nom: { type: "string" }, prixFrancs: { type: "number" } },
        required: ["nom", "prixFrancs"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "type",
    "titre",
    "description",
    "modePrix",
    "prixFrancs",
    "prixEnfantFrancs",
    "dureeMinutes",
    "personnesMin",
    "personnesMax",
    "lieu",
    "infosPratiques",
    "languesParlees",
    "horaires",
    "options",
  ],
  additionalProperties: false,
} as const;

export function consignesRemplissage(): string {
  const types = TYPES_OFFRE.map((t: TypeOffre) => `${t} (${LIBELLES_TYPE[t]})`).join(", ");
  const modes = MODES_PRIX.map((m: ModePrix) => `${m} (${LIBELLES_MODE_PRIX[m]})`).join(", ");
  return [
    "Un vigneron du Valais a dicté une offre pour sa cave (dégustation, visite, événement…). Tu remplis la fiche à partir de sa transcription.",
    "N'invente rien : un champ qui n'est pas dit reste null, une liste reste vide. Les prix sont en francs suisses, TVA incluse.",
    "La transcription vient de la voix : un mot peut être mal entendu. Quand le contexte montre ce qui a été dit, écris-le juste (« une dégustation de Saint-Vin » veut dire « de cinq vins »). Dans le doute, garde le mot tel quel.",
    "Un prix, une durée, un nombre de personnes ou une heure : seulement un nombre écrit dans la transcription. Ne le devine jamais, même quand la phrase semble en attendre un. « Vingt francs, dit pour les jeunes » : prix 20, prix enfant null.",
    `Type, une valeur parmi : ${types}.`,
    `Mode de prix, une valeur parmi : ${modes}.`,
    "Titre : court et accueillant, en français, comme sur une carte. Description : deux ou trois phrases pour le visiteur, en français, avec les mots du vigneron.",
    "Durée en minutes. Personnes : le minimum et le maximum du groupe. Options : les suppléments payants (planchette, raclette…) avec leur prix.",
    "Lieu : seulement si le vigneron donne un autre rendez-vous que chez lui (une adresse, une parcelle, une gare). « À la cave », « au carnotzet », « au caveau », « chez nous » : null, EnCave connaît déjà l'adresse.",
    `Langues parlées pendant la visite : seulement celles qu'il nomme, parmi ${LANGUES.join(", ")}. Horaires : chaque jour et heure qui reviennent chaque semaine, le jour en chiffre (1 = lundi, 7 = dimanche), l'heure au format 09:30. Sans heure précise : liste vide.`,
    "Infos pratiques : ce que le visiteur doit savoir avant de venir (chaussures, parking, accès). N'y répète ni les langues, ni le prix, ni la durée, ni les horaires déjà donnés. Un moment qui n'entre pas dans les horaires (« le 12 juin à dix heures », « le week-end ») s'écrit ici.",
  ].join("\n");
}

/** « 9:30 », « 9h » ou « 9 h 30 » devient « 09:30 » ou « 09:00 » ; le reste est rendu tel quel. */
function heureComplete(heure: string): string {
  const m = heure.trim().match(/^(\d{1,2})\s*(?::|h)\s*(\d{2})?$/i);
  return m ? `${m[1].padStart(2, "0")}:${m[2] ?? "00"}` : heure;
}

/** Les horaires compris, sans doublon ; une heure ou un jour qui n'existe pas est laissé de côté. */
export function horairesDictes(horaires: ExtraitDictee["horaires"]): ExtraitDictee["horaires"] {
  const bons = horaires.map((h) => ({ jour: h.jour, heure: heureComplete(h.heure) })).filter((h) => !verifierHoraire(h.jour, h.heure));
  return bons.filter((h, i) => bons.findIndex((x) => x.jour === h.jour && x.heure === h.heure) === i);
}

/**
 * Comment une offre dictée se réserve : « tous les vendredis à dix-huit heures » donne des créneaux réguliers, même
 * pour un événement. Un groupe reste sur demande. Sans heure dite, le mode de départ du type.
 */
export function modeDicte(type: TypeOffre, horaires: ExtraitDictee["horaires"]): ModeDisponibilite {
  const depart = modeDisponibiliteParDefaut(type);
  return depart !== "sur_demande" && horairesDictes(horaires).length ? "reguliers" : depart;
}

/** Ramène une durée dictée (« une heure et quart ») à la durée proposée la plus proche. */
export function arrondirDuree(minutes: number | null): number | null {
  if (minutes === null || minutes <= 0) return null;
  const proposees = DUREES_PROPOSEES;
  return proposees.reduce((a, b) => (Math.abs(b - minutes) < Math.abs(a - minutes) ? b : a));
}

const francs = (v: number | null) => (v === null ? "" : String(Math.round(v * 100) / 100));
const entier = (v: number | null, defaut: number) => String(v === null ? defaut : Math.max(1, Math.round(v)));

/**
 * Ce que l'IA a compris, complété par les réglages de départ de la cave,
 * sous la forme de la saisie d'une fiche (à valider par `schemaSaisieOffre`).
 */
export function saisieDepuisDictee(extrait: ExtraitDictee, depart: Offre, transcription: string) {
  const min = extrait.personnesMin ?? depart.personnesMin;
  const titre = extrait.titre?.trim() || transcription.trim().split(/[.!?\n]/)[0].slice(0, 80);
  const duree = arrondirDuree(extrait.dureeMinutes) ?? depart.dureeMinutes;
  const type = extrait.type ?? depart.type;
  // Une offre sur demande n'a pas de créneau : les heures dites restent écrites pour le visiteur.
  const heures = modeDicte(type, extrait.horaires) === "reguliers" ? [] : horairesDictes(extrait.horaires);
  const infos = [extrait.infosPratiques?.trim(), heures.length && `Chaque semaine : ${horairesEnClair(heures)}.`].filter(Boolean).join(" ");
  return {
    type,
    titre,
    description: extrait.description?.trim() ?? "",
    modePrix: extrait.modePrix ?? depart.modePrix,
    prix: francs(extrait.prixFrancs),
    prixEnfant: francs(extrait.prixEnfantFrancs),
    duree: duree === null ? "" : String(duree),
    personnesMin: entier(min, depart.personnesMin),
    personnesMax: entier(Math.max(extrait.personnesMax ?? depart.personnesMax, min), depart.personnesMax),
    languesParlees: extrait.languesParlees.length ? [...new Set(extrait.languesParlees)] : [...depart.languesParlees],
    confirmation: confirmationSansChoix(type, depart.confirmation),
    delaiMinHeures: String(depart.delaiMinHeures),
    annulationGratuiteHeures: String(depart.annulationGratuiteHeures),
    lieu: extrait.lieu?.trim() || depart.lieu,
    infosPratiques: infos,
    options: extrait.options.filter((o) => o.nom.trim()).map((o) => ({ nom: o.nom, prix: francs(o.prixFrancs) })),
    traductions: [],
  };
}
