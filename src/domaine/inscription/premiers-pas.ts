/**
 * Les règles pures des quatre premiers pas et du premier jour dans Aujourd'hui (D-099).
 * Rien n'y touche la base ni le réseau.
 */
import { modeDisponibiliteParDefaut, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { LANGUES, LIBELLES_LANGUE, MODES_AVEC_PRIX, MODES_PRIX, type Langue, type TypeOffre } from "@/domaine/offres/choix";
import { formaterChf } from "@/domaine/offres/format";
import { texteDans, titreOffre, type Offre, type ReglagesNouvelleOffre } from "@/domaine/offres/regles";
import { erreursParChamp, lireMontant, schemaSaisieOffre, type OffreSaisie } from "@/domaine/offres/saisie";
import { refusTelephoneCave } from "@/domaine/reservations/regles";
import {
  ADRESSE_MAX,
  DUREE_PREMIERE_OFFRE,
  ENTREES_LISTE,
  MESSAGES_PAS,
  PAS_DE_DEPART,
  PLACES_PREMIERE_OFFRE,
  TITRE_OFFRE_MAX,
  type EntreeListe,
  type PasDeDepart,
} from "./choix";

/* ---------- Les pas ---------- */

export function estPas(valeur: string): valeur is PasDeDepart {
  return (PAS_DE_DEPART as readonly string[]).includes(valeur);
}
/** 1 à 4. */
export const numeroDuPas = (pas: PasDeDepart): number => PAS_DE_DEPART.indexOf(pas) + 1;
export const pasPrecedent = (pas: PasDeDepart): PasDeDepart | null => PAS_DE_DEPART[PAS_DE_DEPART.indexOf(pas) - 1] ?? null;

/** Une offre « sur demande » n'a pas d'horaires : après elle, on passe directement au lien. */
export function pasApresOffre(mode: ModeDisponibilite): PasDeDepart {
  return mode === "sur_demande" ? "lien" : "horaires";
}

/**
 * Comment la première offre se réserve. Le pas 3 ne sait poser que des jours et des heures : un événement encore
 * en brouillon, sans aucune date, passe donc en créneaux réguliers, sinon il serait publié sans rien à réserver.
 */
export function modePremiereOffre(existante: { statut: string; modeDisponibilite: ModeDisponibilite; aDesDates: boolean } | null, modele: { modeDisponibilite: ModeDisponibilite } | undefined, type: TypeOffre): ModeDisponibilite {
  if (modele) return modele.modeDisponibilite;
  if (existante?.statut === "brouillon" && existante.modeDisponibilite === "dates" && !existante.aDesDates) return "reguliers";
  return existante?.modeDisponibilite ?? modeDisponibiliteParDefaut(type);
}

/* ---------- Pas 1 : ta cave ---------- */

export type SaisiePas1 = { langues: string[]; jours: string[]; adresse: string; telephone?: string };
export type ErreursPas1 = Partial<Record<keyof SaisiePas1, string>>;
export type ValeursPas1 = {
  langues: Langue[];
  /** `null` : aucun jour choisi (on ne l'écrit pas comme « fermé »). */
  jours: number[] | null;
  /** `null` : on garde l'adresse actuelle (la commune, au départ). */
  adresse: string | null;
  /** `null` : effacé. Absent : pas demandé, on n'y touche pas. */
  telephone?: string | null;
};

/** Langues, jours d'ouverture (1 = lundi … 7 = dimanche), adresse et téléphone de la cave. */
export function validerPas1(s: SaisiePas1): { ok: true; valeurs: ValeursPas1 } | { ok: false; erreurs: ErreursPas1 } {
  const erreurs: ErreursPas1 = {};
  const connues = new Set(s.langues.filter((l): l is Langue => (LANGUES as readonly string[]).includes(l)));
  if (!s.langues.length || connues.size !== new Set(s.langues).size) erreurs.langues = MESSAGES_PAS.langues;
  const nombres = s.jours.map((j) => (/^\d$/.test(j) ? Number(j) : Number.NaN));
  if (nombres.some((j) => !(j >= 1 && j <= 7))) erreurs.jours = MESSAGES_PAS.jours;
  const adresse = s.adresse.trim();
  if (adresse.length > ADRESSE_MAX) erreurs.adresse = MESSAGES_PAS.adresse;
  const telephone = s.telephone?.trim();
  const refus = telephone && refusTelephoneCave(telephone);
  if (refus) erreurs.telephone = refus;
  if (Object.keys(erreurs).length) return { ok: false, erreurs };
  const jours = [...new Set(nombres)].sort((a, b) => a - b);
  return {
    ok: true,
    valeurs: { langues: LANGUES.filter((l) => connues.has(l)).sort((a, b) => s.langues.indexOf(a) - s.langues.indexOf(b)), jours: jours.length ? jours : null, adresse: adresse || null, ...(telephone !== undefined && { telephone: telephone || null }) },
  };
}

/* ---------- Pas 2 : la première offre ---------- */

/** `modePrix` : la base du prix montrée à l'écran. Absente ou inconnue, celle de l'offre de départ. */
export type ChampsPremiereOffre = { titre: string; prix: string; duree: string; places: string; modePrix?: string };
export type ErreursPremiereOffre = Partial<Record<Exclude<keyof ChampsPremiereOffre, "modePrix"> | "autre", string>>;

/**
 * Ce que l'offre en brouillon dit déjà au visiteur et que le deuxième pas ne demande pas : la cave le lit avant de publier.
 * Le lieu, les langues et le minimum du groupe seulement s'ils diffèrent des réglages de la cave.
 */
export function aRelireAvantPublication(o: Offre, cave: Pick<ReglagesNouvelleOffre, "adresse" | "langues" | "offrePersonnesMinDefaut">): { nom: string; texte: string }[] {
  const memesLangues = o.languesParlees.length === cave.langues.length && o.languesParlees.every((l) => cave.langues.includes(l));
  const lignes: [string, string][] = [
    ["Description", texteDans(o, "fr")?.description ?? ""],
    ["Tarif enfant", o.prixEnfantCentimes === null ? "" : o.prixEnfantCentimes === 0 ? "gratuit" : formaterChf(o.prixEnfantCentimes)],
    ["En option", o.options.map((op) => `${op.nom}, ${formaterChf(op.prixCentimes)}`).join(" ; ")],
    ["Rendez-vous", o.lieu.trim() === cave.adresse.trim() ? "" : o.lieu],
    ["À savoir avant de venir", o.infosPratiques],
    ["Langues pendant la visite", memesLangues ? "" : o.languesParlees.map((l) => LIBELLES_LANGUE[l].toLowerCase()).join(", ")],
    ["Groupe", o.personnesMin === cave.offrePersonnesMinDefaut || o.personnesMin === 1 ? "" : `${o.personnesMin} personnes au minimum`],
  ];
  return lignes.filter(([, texte]) => texte.trim()).map(([nom, texte]) => ({ nom, texte: texte.trim() }));
}

const francs = (centimes: number | null) => (centimes === null ? "" : String(Math.round(centimes) / 100));

/**
 * Ce que la cave saisit au deuxième pas (titre, prix, durée, places) posé sur une offre de départ :
 * une offre neuve (`nouvelleOffre`), ou la première offre déjà écrite, qui garde alors tout le reste.
 * Passe par le même contrôle que la fiche de l'offre.
 */
export function saisieDepuisPremiereOffre(
  c: ChampsPremiereOffre,
  depart: Offre,
): { ok: true; saisie: OffreSaisie } | { ok: false; erreurs: ErreursPremiereOffre } {
  const erreurs: ErreursPremiereOffre = {};
  const titre = c.titre.trim();
  if (!titre) erreurs.titre = MESSAGES_PAS.titre;
  else if (titre.length > TITRE_OFFRE_MAX) erreurs.titre = MESSAGES_PAS.titreLong;
  const modePrix = MODES_PRIX.find((m) => m === c.modePrix) ?? depart.modePrix;
  // « Gratuit » ou « sur devis » : l'écran ne demande pas de prix.
  const avecPrix = MODES_AVEC_PRIX.includes(modePrix);
  const prix = avecPrix ? lireMontant(c.prix) : null;
  if (avecPrix && (prix === null || prix === 0)) erreurs.prix = MESSAGES_PAS.prix;
  else if (Number.isNaN(prix)) erreurs.prix = MESSAGES_PAS.prixIllisible;
  const duree = /^\d+$/.test(c.duree.trim()) ? Number(c.duree) : Number.NaN;
  if (!(duree >= DUREE_PREMIERE_OFFRE.min && duree <= DUREE_PREMIERE_OFFRE.max)) erreurs.duree = MESSAGES_PAS.duree;
  const places = /^\d+$/.test(c.places.trim()) ? Number(c.places) : Number.NaN;
  if (!(places >= PLACES_PREMIERE_OFFRE.min && places <= PLACES_PREMIERE_OFFRE.max)) erreurs.places = MESSAGES_PAS.places;
  if (Object.keys(erreurs).length) return { ok: false, erreurs };

  const lu = schemaSaisieOffre.safeParse({
    type: depart.type,
    titre,
    description: texteDans(depart, "fr")?.description ?? "",
    modePrix,
    prix: francs(prix),
    prixEnfant: francs(depart.prixEnfantCentimes),
    duree: String(duree),
    personnesMin: String(Math.min(depart.personnesMin, places)),
    personnesMax: String(places),
    languesParlees: [...depart.languesParlees],
    confirmation: depart.confirmation,
    delaiMinHeures: String(depart.delaiMinHeures),
    annulationGratuiteHeures: String(depart.annulationGratuiteHeures),
    modePaiement: depart.modePaiement,
    acomptePourcent: depart.acomptePourcent === null ? "" : String(depart.acomptePourcent),
    lieu: depart.lieu,
    infosPratiques: depart.infosPratiques,
    options: depart.options.map((o) => ({ nom: o.nom, prix: francs(o.prixCentimes) })),
    traductions: [],
  });
  if (!lu.success) return { ok: false, erreurs: { autre: Object.values(erreursParChamp(lu.error))[0] ?? MESSAGES_PAS.autre } };
  return { ok: true, saisie: lu.data };
}

export { resumeCreneaux } from "./resume-creneaux";

/* ---------- Aujourd'hui, premier jour ---------- */

export type EtatOuverture = "publier" | "horaires" | "ouverte" | "masquee";

/** La carte dorée : pas d'offre en ligne, offre sans créneau, cave ouverte ; plus rien dès la première réservation. */
export function etatOuverture(e: { offresPubliees: number; offresReservables: number; reservations: number }): EtatOuverture {
  if (e.reservations > 0) return "masquee";
  if (e.offresPubliees === 0) return "publier";
  return e.offresReservables === 0 ? "horaires" : "ouverte";
}

export type EntreeDeListe = { cle: EntreeListe; fait: boolean };

/** Une offre publiée est « traduite » quand chaque autre langue de la cave a un texte relu. */
export function offreTraduite(offre: Offre, languesCave: readonly Langue[]): boolean {
  return languesCave.filter((l) => l !== "fr").every((l) => {
    const t = texteDans(offre, l);
    return !!t && t.etat === "relu" && !!t.titre.trim();
  }) && !!titreOffre(offre);
}

/** La liste « Pour aller plus loin », cochée d'après ce qui existe vraiment en base. */
export function entreesDeLaListe(e: {
  offrePubliee: boolean;
  /** Faux : « Encaisser en ligne » ne peut pas aboutir pour cette cave, la ligne n'existe pas. */
  paiementVisible: boolean;
  paiementPret: boolean;
  membres: number;
  pasOuverts: readonly string[];
  languesCave: readonly string[];
  offreTraduite: boolean;
}): EntreeDeListe[] {
  const autresLangues = e.languesCave.some((l) => l !== "fr");
  const fait: Record<EntreeListe, boolean> = {
    offre: e.offrePubliee,
    paiement: e.paiementPret,
    equipe: e.membres > 1,
    module: e.pasOuverts.includes("module"),
    messages: e.pasOuverts.includes("messages"),
    traduction: e.offreTraduite,
  };
  return ENTREES_LISTE.filter((cle) => (cle !== "traduction" || (autresLangues && e.offrePubliee)) && (cle !== "paiement" || e.paiementVisible)).map((cle) => ({ cle, fait: fait[cle] }));
}

/** « 2 sur 5 ». */
export function avancementListe(liste: EntreeDeListe[]): { faits: number; total: number } {
  return { faits: liste.filter((e) => e.fait).length, total: liste.length };
}

/** La liste s'affiche tant que la cave ne l'a pas masquée et qu'il reste quelque chose à faire. */
export function listeVisible(liste: EntreeDeListe[], masqueeLe: Date | null): boolean {
  const { faits, total } = avancementListe(liste);
  return !masqueeLe && faits < total;
}
