/**
 * Valider ce que la cave saisit dans la fiche d'une offre (E1.2 à E1.10).
 * Les messages d'erreur suivent la voix du design system : ce qui s'est passé, quoi faire.
 */
import { z } from "zod";
import { MODES_PAIEMENT } from "@/domaine/paiement/choix";
import { acompteValide, MESSAGES_PAIEMENT } from "@/domaine/paiement/regles";
import { formaterChf } from "./format";
import { CONFIRMATIONS, DUREE_OFFRE, ETATS_TEXTE, LANGUES, MODES_AVEC_PRIX, MODES_PRIX, PRIX_MAX_CENTIMES, TYPES_OFFRE } from "./choix";

/** Le lieu de rendez-vous, dans chaque langue (aussi la limite donnée à l'IA qui le traduit). */
export const LIEU_MAX = 300;
/** Le nom d'une option, dans chaque langue. */
export const OPTION_MAX = 120;

const PRIX_TROP_GRAND = `Ce prix est trop grand : ${formaterChf(PRIX_MAX_CENTIMES)} au plus.`;

/** « 25 », « 25,50 », « 25.5 », « 1'250 » → centimes. Vide → null. Autre chose → NaN. */
export function lireMontant(saisie: string): number | null {
  const propre = saisie.trim().replace(/['’\s]/g, "").replace(",", ".");
  if (propre === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(propre)) return Number.NaN;
  return Math.round(Number(propre) * 100);
}

const montant = (message: string) =>
  z
    .string()
    .default("")
    .transform((v) => lireMontant(v))
    .refine((v) => v === null || (Number.isFinite(v) && v >= 0), { message })
    .refine((v) => v === null || !(v > PRIX_MAX_CENTIMES), { message: PRIX_TROP_GRAND });

const entier = (message: string, min: number) =>
  z.coerce.number({ message }).int({ message }).min(min, { message });

export const schemaSaisieOffre = z
  .object({
    type: z.enum(TYPES_OFFRE, { message: "Choisis le type d'offre." }),
    titre: z.string().trim().min(1, { message: "Donne au moins un titre en français." }).max(120, {
      message: "Le titre tient en 120 caractères.",
    }),
    description: z.string().trim().max(2000, { message: "La description tient en 2000 caractères." }).default(""),
    modePrix: z.enum(MODES_PRIX, { message: "Choisis comment se calcule le prix." }),
    prix: montant("Écris le prix en francs, par exemple 25 ou 25,50."),
    prixEnfant: montant("Écris le tarif enfant en francs, ou 0 pour gratuit."),
    duree: z
      .string()
      .default("")
      .transform((v) => (v === "" ? null : Number(v)))
      .refine((v) => v === null || (Number.isInteger(v) && v >= DUREE_OFFRE.min && v <= DUREE_OFFRE.max), {
        message: `Écris la durée en minutes, entre ${DUREE_OFFRE.min} et ${DUREE_OFFRE.max} minutes (par exemple 75).`,
      }),
    personnesMin: entier("Le minimum est d'au moins 1 personne.", 1),
    personnesMax: entier("Le maximum est d'au moins 1 personne.", 1),
    languesParlees: z
      .array(z.enum(LANGUES, { message: "Langue inconnue." }))
      .min(1, { message: "Choisis au moins une langue parlée pendant la visite." }),
    confirmation: z.enum(CONFIRMATIONS, { message: "Choisis le mode de confirmation." }),
    delaiMinHeures: entier("Le délai minimum ne peut pas être négatif.", 0),
    annulationGratuiteHeures: entier("Le délai d'annulation ne peut pas être négatif.", 0),
    modePaiement: z.enum(MODES_PAIEMENT, { message: "Choisis comment le visiteur paie." }).default("sur_place"),
    acomptePourcent: z
      .string()
      .default("")
      .transform((v) => (v.trim() === "" ? null : Number(v)))
      .refine((v) => v === null || Number.isInteger(v), { message: MESSAGES_PAIEMENT.acompte }),
    lieu: z.string().trim().max(LIEU_MAX).default(""),
    infosPratiques: z.string().trim().max(2000).default(""),
    options: z
      .array(
        z.object({
          nom: z.string().trim().min(1, { message: "Donne un nom à chaque option." }).max(OPTION_MAX, { message: `Le nom d'une option tient en ${OPTION_MAX} caractères.` }),
          prix: montant("Écris le prix de l'option en francs."),
        }),
      )
      .default([]),
    traductions: z
      .array(
        z.object({
          langue: z.enum(LANGUES),
          titre: z.string().max(120, { message: "Le titre tient en 120 caractères." }).default(""),
          description: z.string().max(2000, { message: "La description tient en 2000 caractères." }).default(""),
          lieu: z.string().max(LIEU_MAX, { message: `Le lieu tient en ${LIEU_MAX} caractères.` }).default(""),
          options: z.array(z.string().max(OPTION_MAX, { message: `Le nom d'une option tient en ${OPTION_MAX} caractères.` })).optional(),
          etat: z.enum(ETATS_TEXTE),
        }),
      )
      .default([]),
  })
  .superRefine((v, ctx) => {
    if (v.personnesMax < v.personnesMin) {
      ctx.addIssue({
        code: "custom",
        path: ["personnesMax"],
        message: "Le maximum doit être au moins égal au minimum.",
      });
    }
    if (v.modePaiement === "acompte" && (v.acomptePourcent === null || !acompteValide(v.acomptePourcent))) {
      ctx.addIssue({ code: "custom", path: ["acomptePourcent"], message: MESSAGES_PAIEMENT.acompte });
    }
    if ((v.modePaiement === "acompte" || v.modePaiement === "complet") && (v.modePrix === "gratuit" || v.modePrix === "sur_devis")) {
      ctx.addIssue({ code: "custom", path: ["modePaiement"], message: "Le paiement en ligne demande un prix fixé : choisis « sur place » ou « sans paiement »." });
    }
    // E8 : le visiteur paie au moment de réserver ; une offre validée par la cave n'a pas encore de place sûre à ce moment-là.
    if ((v.modePaiement === "acompte" || v.modePaiement === "complet") && v.confirmation === "par_la_cave") {
      ctx.addIssue({ code: "custom", path: ["modePaiement"], message: MESSAGES_PAIEMENT.confirmation });
    }
    v.options.forEach((o, i) => {
      if (!o.prix) {
        ctx.addIssue({ code: "custom", path: ["options", i, "prix"], message: "Une option payante a un prix." });
      }
    });
  })
  .transform((v) => ({
    ...v,
    // E1.3 : sans prix pour « gratuit » et « sur devis ».
    prix: MODES_AVEC_PRIX.includes(v.modePrix) ? v.prix : null,
    options: v.options.map((o) => ({ nom: o.nom, prixCentimes: o.prix as number })),
  }));

export type SaisieOffre = z.input<typeof schemaSaisieOffre>;
export type OffreSaisie = z.output<typeof schemaSaisieOffre>;

/** Les erreurs, par champ, pour les afficher sous chaque champ. */
export function erreursParChamp(erreur: z.ZodError): Record<string, string> {
  const resultat: Record<string, string> = {};
  for (const issue of erreur.issues) {
    const cle = issue.path.join(".") || "_";
    resultat[cle] ??= issue.message;
  }
  return resultat;
}
