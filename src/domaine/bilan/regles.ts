/**
 * E4.8 et D-152 — Le bilan d'une cave pour un mois : des règles pures, sans base ni nom de visiteur.
 * Un chiffre qu'on ne peut pas compter vaut « pas compté », jamais 0. Les dates sont en heure suisse.
 */
import { libelleMois } from "@/domaine/calendrier/format";
import { ajouterJours, dateLocale, heureLocale, jourDeSemaine, lundiDe, type DateLocale } from "@/domaine/calendrier/heure";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { libelleDuree } from "@/domaine/offres/format";
import { CANAUX, LIBELLES_CANAL, type Canal, type StatutReservation } from "@/domaine/reservations/choix";
import { personnes } from "@/domaine/reservations/regles";

export const PAS_COMPTE = "pas compté";
export type Chiffre = number | typeof PAS_COMPTE;

/** Le journal compte l'assistant et la première ouverture des fiches depuis ce jour (D-152). Avant, rien n'est su. */
export const MESURES_DEPUIS: DateLocale = "2026-12-25";
/** « Le soir » : le caveau est fermé, personne ne répond au téléphone. */
const SOIR = "18:00";
const MATIN = "08:00";
const DIMANCHE = 7;
/** Sous ce nombre de réservations, le pilote se prolonge au lieu de conclure (`docs/pilote.md`). */
const SEUIL_PILOTE = 30;

/** Les réservations qui tiennent : ni en attente, ni en cours de paiement, ni annulées. Une absence compte. */
const QUI_TIENNENT: readonly StatutReservation[] = ["confirmee", "venue", "absente"];

export type ReservationBilan = {
  date: DateLocale;
  adultes: number;
  enfants: number;
  langue: Langue;
  canal: Canal;
  statut: StatutReservation;
  creeeLe: Date;
  vueLe: Date | null;
  /** Notée au journal de la création. */
  marque: "assistant" | "reprise" | null;
};

/** Comment une réponse est partie. `inconnue` : validée avant que le journal le note. */
export type GenreReponse = "telle_quelle" | "corrigee" | "a_la_main" | "automatique" | "inconnue";

export type DemandeBilan = {
  recueLe: Date;
  /** Collée par la cave ou arrivée seule ; vide avant que le journal le note. */
  source: "collee" | "recue" | null;
  /** L'assistant avait préparé un texte ; vide avant que le journal le note. */
  brouillon: boolean | null;
  /** La dernière réponse, si elle est partie. */
  reponse: { le: Date; genre: GenreReponse } | null;
};

export type DonneesBilan = {
  ouverteLe: Date;
  reservations: ReservationBilan[];
  demandes: DemandeBilan[];
  /** Quand la cave a posé une question à son assistant. */
  questions: Date[];
  /** Quand une personne de la cave a fait un geste noté au journal. */
  gestes: Date[];
};

export type Bilan = {
  mois: string;
  ouverteLe: DateLocale;
  calculeLe: DateLocale;
  visites: { visites: number; personnes: number; absences: number };
  prises: { total: number; parCanal: Record<Canal, number>; partDuSite: Chiffre };
  site: { soirOuDimanche: number; autreLangue: number };
  demandes: { total: number; collees: Chiffre; recues: Chiffre };
  reponses: { tellesQuelles: Chiffre; corrigees: Chiffre; remplacees: Chiffre; automatiques: Chiffre; nonClassees: number };
  delai: { medianMinutes: Chiffre; mesurees: Chiffre };
  assistant: { questions: Chiffre; reservations: Chiffre };
  ouvertures: { mesurees: Chiffre; jourMeme: Chiffre; jamais: Chiffre };
  pilote: { semainesActives: number; semaines: number; reservations: number; recopiees: number };
};

export const estMois = (v: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

/** Pourquoi ce mois n'a pas de bilan, ou `null`. */
export function refusMois(mois: string, ouverteLe: Date, maintenant: Date): string | null {
  if (!estMois(mois)) return "Le mois s'écrit AAAA-MM, par exemple 2027-01.";
  if (mois > dateLocale(maintenant).slice(0, 7)) return "Ce mois n'a pas commencé.";
  if (mois < dateLocale(ouverteLe).slice(0, 7)) return `La cave a ouvert le ${jourCourt(dateLocale(ouverteLe))} : pas de bilan avant.`;
  return null;
}

/** Le bilan part le 1er ; une tâche du soir manquée se rattrape jusqu'à ce jour du mois, jamais après (D-160). */
const DERNIER_JOUR = 3;

/** Le premier jour du mois dont le bilan peut partir aujourd'hui, ou `null`. Vaut pour la préparation et pour chaque nouvel essai. */
export function moisAEnvoyer(maintenant: Date): DateLocale | null {
  const aujourdhui = dateLocale(maintenant);
  if (Number(aujourdhui.slice(8, 10)) > DERNIER_JOUR) return null;
  return `${ajouterJours(`${aujourdhui.slice(0, 7)}-01`, -1).slice(0, 7)}-01`;
}

/** Le journal a commencé pendant ce mois : les chiffres de l'assistant ne le couvrent pas en entier. */
export function mesureIncomplete(b: Pick<Bilan, "mois" | "ouverteLe">): boolean {
  const premierJour = `${b.mois}-01` > b.ouverteLe ? `${b.mois}-01` : b.ouverteLe;
  return premierJour <= MESURES_DEPUIS;
}

function mediane(valeurs: number[]): Chiffre {
  if (!valeurs.length) return PAS_COMPTE;
  const v = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(v.length / 2);
  return v.length % 2 ? v[milieu] : (v[milieu - 1] + v[milieu]) / 2;
}

function leSoirOuDimanche(instant: Date): boolean {
  const heure = heureLocale(instant);
  return heure >= SOIR || heure < MATIN || jourDeSemaine(dateLocale(instant)) === DIMANCHE;
}

export function calculerBilan(d: DonneesBilan, mois: string, maintenant: Date): Bilan {
  const duMois = (instant: Date) => dateLocale(instant).startsWith(mois);
  const nombre = <T>(liste: T[], garder: (x: T) => boolean) => liste.filter(garder).length;
  // Un mois fini avant les premières mesures : ces chiffres-là n'existent pas.
  const mesure = (n: number): Chiffre => (mois < MESURES_DEPUIS.slice(0, 7) ? PAS_COMPTE : n);
  const tiennent = d.reservations.filter((r) => QUI_TIENNENT.includes(r.statut));

  const visites = tiennent.filter((r) => r.date.startsWith(mois));
  const prises = tiennent.filter((r) => r.marque !== "reprise" && duMois(r.creeeLe));
  const duSite = prises.filter((r) => r.canal === "site");

  const demandes = d.demandes.filter((x) => duMois(x.recueLe));
  const repondues = d.demandes.flatMap((x) => (x.reponse && duMois(x.reponse.le) ? [{ ...x, reponse: x.reponse }] : []));
  const deGenre = (g: GenreReponse) => nombre(repondues, (x) => x.reponse.genre === g);
  const delais = repondues.filter((x) => x.source === "recue").map((x) => (x.reponse.le.getTime() - x.recueLe.getTime()) / 60_000);

  // Une demande du site pas encore acceptée compte ici : la cave devait aussi l'ouvrir.
  // Les deux dates égales : une ligne d'avant la mesure (migration 0027).
  const aOuvrir = d.reservations.filter(
    (r) => r.canal === "site" && duMois(r.creeeLe) && (r.statut === "demandee" || QUI_TIENNENT.includes(r.statut)) && r.vueLe?.getTime() !== r.creeeLe.getTime(),
  );

  const lundi = (instant: Date) => lundiDe(dateLocale(instant));
  const semaines = Math.round((Date.parse(lundi(maintenant)) - Date.parse(lundi(d.ouverteLe))) / (7 * 86_400_000)) + 1;

  return {
    mois,
    ouverteLe: dateLocale(d.ouverteLe),
    calculeLe: dateLocale(maintenant),
    visites: { visites: visites.length, personnes: visites.reduce((n, r) => n + personnes(r), 0), absences: nombre(visites, (r) => r.statut === "absente") },
    prises: {
      total: prises.length,
      parCanal: Object.fromEntries(CANAUX.map((c) => [c, nombre(prises, (r) => r.canal === c)])) as Record<Canal, number>,
      partDuSite: prises.length ? Math.round((100 * duSite.length) / prises.length) : PAS_COMPTE,
    },
    site: { soirOuDimanche: nombre(duSite, (r) => leSoirOuDimanche(r.creeeLe)), autreLangue: nombre(duSite, (r) => r.langue !== LANGUE_DE_SAISIE) },
    demandes: { total: demandes.length, collees: mesure(nombre(demandes, (x) => x.source === "collee")), recues: mesure(nombre(demandes, (x) => x.source === "recue")) },
    reponses: {
      tellesQuelles: mesure(deGenre("telle_quelle")),
      corrigees: mesure(deGenre("corrigee")),
      remplacees: mesure(nombre(repondues, (x) => x.reponse.genre === "a_la_main" && x.brouillon === true)),
      automatiques: mesure(deGenre("automatique")),
      nonClassees: nombre(repondues, (x) => x.reponse.genre === "inconnue" || (x.reponse.genre === "a_la_main" && x.brouillon === null)),
    },
    delai: { medianMinutes: mediane(delais), mesurees: mesure(delais.length) },
    assistant: { questions: mesure(nombre(d.questions, duMois)), reservations: mesure(nombre(d.reservations, (r) => r.marque === "assistant" && duMois(r.creeeLe))) },
    ouvertures: {
      mesurees: mesure(aOuvrir.length),
      jourMeme: mesure(nombre(aOuvrir, (r) => r.vueLe !== null && dateLocale(r.vueLe) === dateLocale(r.creeeLe))),
      jamais: mesure(nombre(aOuvrir, (r) => r.vueLe === null)),
    },
    pilote: {
      semainesActives: new Set(d.gestes.map(lundi)).size,
      semaines,
      reservations: nombre(tiennent, (r) => r.marque !== "reprise"),
      recopiees: nombre(d.reservations, (r) => r.marque === "reprise"),
    },
  };
}

/** « 25.12.2026 » */
const jourCourt = (d: DateLocale) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.${d.slice(0, 4)}`;

/** Le bilan en texte simple : il se colle tel quel dans un message. */
export function texteBilan(nomCave: string, b: Bilan): string {
  const pourcent = (c: Chiffre) => (c === PAS_COMPTE ? c : `${c} %`);
  return [
    `${nomCave}, bilan : ${libelleMois(`${b.mois}-01`)}`,
    `Calculé le ${jourCourt(b.calculeLe)}. Cave ouverte le ${jourCourt(b.ouverteLe)}.`,
    ...(b.calculeLe.startsWith(b.mois) ? ["Le mois n'est pas fini : ces chiffres vont changer."] : []),
    ...(mesureIncomplete(b) ? [`L'assistant et les ouvertures de fiche ne se comptent que depuis le ${jourCourt(MESURES_DEPUIS)}.`] : []),
    "",
    "Visites du mois",
    `- Visites : ${b.visites.visites}`,
    `- Personnes : ${b.visites.personnes}`,
    `- Absences, comprises dans les visites : ${b.visites.absences}`,
    "",
    "Réservations prises dans le mois, sans celles recopiées du carnet",
    `- En tout : ${b.prises.total}`,
    ...CANAUX.map((c) => `- ${LIBELLES_CANAL[c]} : ${b.prises.parCanal[c]}`),
    `- Part venue du site : ${pourcent(b.prises.partDuSite)}`,
    `- Du site, prises de 18 h à 8 h ou un dimanche : ${b.site.soirOuDimanche}`,
    `- Du site, en allemand ou en anglais : ${b.site.autreLangue}`,
    "",
    "Messages de visiteurs dans Demandes",
    `- Arrivés dans le mois : ${b.demandes.total}`,
    `- Collés par la cave : ${b.demandes.collees}`,
    `- Reçus directement : ${b.demandes.recues}`,
    `- Délai médian pour répondre aux messages reçus directement : ${b.delai.medianMinutes === PAS_COMPTE ? PAS_COMPTE : delaiEnClair(b.delai.medianMinutes)}`,
    `- Réponses mesurées pour ce délai : ${b.delai.mesurees}`,
    "",
    "Brouillons de l'assistant, réponses données dans le mois",
    `- Validés tels quels : ${b.reponses.tellesQuelles}`,
    `- Validés après correction : ${b.reponses.corrigees}`,
    `- Remplacés par une réponse à la main : ${b.reponses.remplacees}`,
    `- Partis en automatique : ${b.reponses.automatiques}`,
    ...(b.reponses.nonClassees ? [`- D'avant la mesure, pas classés : ${b.reponses.nonClassees}`] : []),
    "",
    "Assistant de la cave",
    `- Questions posées : ${b.assistant.questions}`,
    `- Réservations inscrites par lui : ${b.assistant.reservations}`,
    "",
    "Réservations et demandes du site, ouvertes par la cave",
    `- Mesurées : ${b.ouvertures.mesurees}`,
    `- Ouvertes le jour même : ${b.ouvertures.jourMeme}`,
    `- Jamais ouvertes : ${b.ouvertures.jamais}`,
    "",
    "Critères du pilote, depuis l'ouverture",
    `- Semaines avec au moins un geste de la cave : ${b.pilote.semainesActives} sur ${b.pilote.semaines}, semaine en cours comprise`,
    `- Réservations, sans celles du carnet : ${b.pilote.reservations} (${SEUIL_PILOTE} pour conclure)`,
    `- Lignes recopiées du carnet : ${b.pilote.recopiees}`,
    ...["8 réservations sur 10 par EnCave", "Réservation perdue", "Double réservation", "Oui écrit", "Facture payée"].map((c) => `- ${c} : ${PAS_COMPTE}`),
  ].join("\n");
}

const delaiEnClair = (minutes: number) => (minutes < 1 ? "moins d'une minute" : libelleDuree(Math.round(minutes)));
