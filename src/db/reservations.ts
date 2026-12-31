/**
 * Lire et écrire les réservations et les visiteurs d'une cave (E3). Tout passe par `avecCave()` :
 * une cave ne voit ni ne touche les réservations d'une autre.
 * « Prévenir le visiteur » = une ligne dans `messages_visiteur` ; `src/db/notifications.ts` l'envoie (E4). Rien ne part d'ici.
 */
import { verrouiller } from "./limites";
import { abandonnerEnAttente, rembourserALAnnulation } from "./argent";
import { quantiteOption } from "@/domaine/offres/quantite-option";
import { lieuDans, optionsReserveesDans } from "@/domaine/offres/regles";
import { etatLien, type DonneesMessage } from "@/domaine/notifications/regles";
import { MONTANT_MAX_CENTIMES, optionsEdition } from "@/domaine/reservations/regles";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, ne, or, sql, type AnyColumn, type SQL } from "drizzle-orm";
import { avecCave, type Base, type Transaction, estUuid } from "./client";
import { contexteDe, lireDisponibilites, peutEncoreVenir, quiCompte } from "./calendrier";
import type { Cave } from "./offres";
import { alerterCave, messageUtile } from "./notifications";
import { accordsNouvelles, caves, journal, messagesCave, messagesVisiteur, modelesMessages, offreOptions, offreTextes, offres, paiements, reservations, visiteurs } from "./schema";
import { creneauAHeure, type OffreCalendrier } from "@/domaine/calendrier/regles";
import { ajouterJours, dateLocale, estDateLocale, estHeureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { emailValide, normaliserEmail } from "@/domaine/connexion/email";
import { libelleJour, premierDuMois } from "@/domaine/calendrier/format";
import { LANGUE_DE_SAISIE, PRIX_MAX_CENTIMES, type Langue } from "@/domaine/offres/choix";
import type { EtatEnvoi } from "@/domaine/notifications/choix";
import {
  actionsPossibles,
  filtrer,
  HORIZON_SAISIE_CAVE_JOURS,
  libelleHistorique,
  LETTRES_ACCENTUEES,
  montantReservation,
  MESSAGES_RESERVATION,
  MOTIF_ERREUR,
  MOTIF_VISITEUR,
  CHIFFRES_TELEPHONE_MIN,
  autreNom,
  normaliserContact,
  refusContact,
  sansAccents,
  verifierPlace,
  verifierSaisie,
  type Acteur,
  type Action,
  type Canal,
  type EtatDevis,
  type Filtre,
  type OptionReservee,
  type StatutReservation,
  type TypeMessage,
} from "@/domaine/reservations/regles";

/** Une saisie refusée par une règle des réservations : le message est pour la cave. */
export class SaisieReservationRefusee extends Error {}

/** E3.1 — Le premier envoi était arrivé, puis la cave a mis autre chose dans la même saisie : une autre visite, à enregistrer à part. */
export class PremierEnvoiArrive extends SaisieReservationRefusee {
  constructor(message: string, readonly reservationId: string) {
    super(message);
  }
}

const HEURE_MS = 3_600_000;
/** Au-delà, la recherche demande de préciser (la liste reste rapide sur téléphone). */
export const LIMITE_LISTE = 200;

/** Un jeton de lien personnel bien formé : rien d'autre n'est cherché en base. */
export const estJeton = (j: string) => /^[0-9a-f]{64}$/.test(j);

/** La réservation d'un lien personnel. `verrou` : pour l'écrire ensuite. */
export async function parJeton(tx: Transaction, jeton: string, verrou = false) {
  if (!estJeton(jeton)) return null;
  const q = tx.select().from(reservations).where(eq(reservations.jeton, jeton));
  const [r] = verrou ? await q.for("update") : await q;
  return r ?? null;
}

export type NouvelleReservation = {
  cleSoumission?: string;
  /** Le total montré à l'écran (`null` : sur devis). Un autre total aujourd'hui, et rien n'est enregistré. */
  montantAffiche?: number | null;
  offreId: string;
  date: string;
  heure: string;
  adultes: number;
  enfants: number;
  nom: string;
  /** Téléphone ou e-mail, dans un seul champ (maquette). */
  contact: string;
  langue: string;
  canal: string;
  remarques: string;
  passeConfirme?: boolean;
  options: { optionId: string; quantite: number }[];
  forcer: boolean | "capacite";
  /** E3 — La cave a choisi elle-même une heure hors des horaires de l'offre. Jamais posé par le visiteur ni l'assistant. */
  heureLibre?: boolean;
  /** D-152 — Notée au journal de la création, pour le bilan : inscrite par l'assistant, ou recopiée du carnet de la cave (aucune confirmation ne part). */
  marque?: "assistant" | "reprise";
  /** Réserver pour un visiteur connu (depuis sa fiche). */
  visiteurId?: string;
};

export type ChangementReservation = { montantAffiche?: number | null; version?: string; options?: NouvelleReservation["options"]; date: string; heure: string; adultes: number; enfants: number; remarques: string; forcer: boolean; heureLibre?: boolean };

type Ligne = typeof reservations.$inferSelect;

export async function noter(tx: Transaction, caveId: string, objet: "reservation" | "visiteur", objetId: string, action: string, details: object = {}, par: Acteur = "cave") {
  await tx.insert(journal).values({ caveId, objet, objetId, action, details: { ...details, par } });
}

/** Prépare un message au visiteur, s'il a un e-mail ou un téléphone. Rend son e-mail. */
export async function prevenir(tx: Transaction, caveId: string, r: Pick<Ligne, "id" | "visiteurId" | "langue">, type: TypeMessage, details: object = {}): Promise<string | null> {
  const [v] = await tx.select({ email: visiteurs.email, telephone: visiteurs.telephone }).from(visiteurs).where(eq(visiteurs.id, r.visiteurId));
  if (!v?.email && !v?.telephone) return null;
  await tx.insert(messagesVisiteur).values({ caveId, reservationId: r.id, type, langue: r.langue, details });
  return v.email;
}

function refuser(message: string): never {
  throw new SaisieReservationRefusee(message);
}

/** L'offre, verrouillée jusqu'à la fin de la transaction : deux saisies sur la même offre passent l'une après l'autre. */
export async function offreVerrouillee(tx: Transaction, offreId: string) {
  if (!estUuid(offreId)) refuser(MESSAGES_RESERVATION.offre);
  const [o] = await tx.select().from(offres).where(eq(offres.id, offreId)).for("update");
  if (!o || o.statut !== "publiee" || o.archiveeLe) refuser(MESSAGES_RESERVATION.offre);
  // Les places se comptent sur toute la cave (offres incompatibles, même salle) : une réservation à la fois par cave (audit n° 3).
  // D-126 : offre puis cave, avant toute insertion. NO KEY UPDATE sérialise les
  // contrôles de places sans bloquer les KEY SHARE des clés étrangères (journal, messages…).
  await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, o.caveId)).for("no key update");
  return o;
}

/**
 * E3.2 et E3.6 — Le créneau visé a-t-il la place ? Calculé comme l'agenda (E2), avec les réservations en base.
 * Une offre sur demande accepte toute date et heure à venir ; les autres aussi avec `heureLibre` (jamais pour un visiteur).
 */
async function controlerPlace(
  tx: Transaction,
  cave: Cave,
  o: typeof offres.$inferSelect,
  date: string,
  heure: string,
  personnes: number,
  forcer: NouvelleReservation["forcer"],
  maintenant: Date,
  { exclure, passeConfirme, parVisiteur, heureLibre }: { exclure?: string; passeConfirme?: boolean; parVisiteur?: boolean; heureLibre?: boolean },
) {
  if (!estDateLocale(date) || !estHeureLocale(heure) || !instantDepuis(date, heure)) refuser(MESSAGES_RESERVATION.date);
  if (date > ajouterJours(dateLocale(maintenant), HORIZON_SAISIE_CAVE_JOURS)) refuser(MESSAGES_RESERVATION.tropLoin);
  const c = await creneauVise(tx, cave, o, date, heure, maintenant, exclure, heureLibre && !parVisiteur);
  if (!c) refuser(MESSAGES_RESERVATION.heure);
  if (parVisiteur && (o.modeDisponibilite === "sur_demande" || c.etat !== "ouvert")) refuser(MESSAGES_RESERVATION.heure);
  if (c.debut <= maintenant && !passeConfirme) refuser(MESSAGES_RESERVATION.passe);
  const place = c.etat === "passe" ? { ...c, etat: "ouvert" as const } : c;
  const refus = verifierPlace(place, personnes, forcer);
  if (refus) refuser(refus);
  // « forcée » seulement quand la cave a vraiment passé outre une règle.
  return {
    forcee: forcer && verifierPlace(place, personnes, false) !== null,
    fermetureEtDepassement: place.etat === "ferme" && personnes > place.restantes,
  };
}

/**
 * Le créneau visé, calculé comme l'agenda (E2) avec les réservations en base, ou `undefined` s'il n'existe pas.
 * Une offre sur demande accepte toute date et heure : le créneau est celui que la cave et le visiteur choisissent.
 * `heureLibre` : la cave seule vise une heure hors de la grille (E3).
 */
export async function creneauVise(tx: Transaction, cave: Cave, o: typeof offres.$inferSelect, date: string, heure: string, maintenant: Date, exclure?: string, heureLibre = false) {
  const dispo = await lireDisponibilites(tx, exclure);
  const autres = await tx
    .select({ id: offres.id, statut: offres.statut, archiveeLe: offres.archiveeLe, personnesMax: offres.personnesMax, dureeMinutes: offres.dureeMinutes, delaiMinHeures: offres.delaiMinHeures, modeDisponibilite: offres.modeDisponibilite })
    .from(offres);
  let calcul: OffreCalendrier = autres.find((x) => x.id === o.id)!;
  if (o.modeDisponibilite === "sur_demande") {
    // Sur demande : le créneau est celui que la cave et le visiteur choisissent.
    calcul = { ...calcul, modeDisponibilite: "dates" };
    dispo.dates.push({ id: "", offreId: o.id, date, heure });
    // E2.6 — Une offre sur demande n'est jamais bloquée par un rendez-vous d'un agenda relié.
    dispo.externes = [];
  }
  const c = creneauAHeure(calcul, date, heure, autres, dispo, contexteDe(cave, maintenant));
  return c?.horsGrille && !heureLibre ? undefined : c;
}

/** Le visiteur : connu par son id, ou retrouvé par e-mail ou téléphone, sinon créé. Jamais par le nom seul. `nomFiche` : le nom tapé était un autre, celui de la fiche reste. */
export async function visiteurPour(tx: Transaction, caveId: string, s: NouvelleReservation, langue: Langue): Promise<{ id: string; nomFiche?: string }> {
  const ecartDeNom = (nomFiche: string) => (autreNom(s.nom, nomFiche) ? { nomFiche } : {});
  if (s.visiteurId) {
    if (!estUuid(s.visiteurId)) refuser(MESSAGES_RESERVATION.introuvable);
    const [v] = await tx.select({ id: visiteurs.id, nom: visiteurs.nom }).from(visiteurs).where(eq(visiteurs.id, s.visiteurId));
    if (!v) refuser(MESSAGES_RESERVATION.introuvable);
    return { id: v.id, ...ecartDeNom(v.nom) };
  }
  const { email, telephone } = normaliserContact(s.contact);
  const connu = await trouverParContact(tx, email, telephone);
  if (connu) {
    // Ce qui manque à sa fiche est complété ; ce qu'elle contient n'est jamais remplacé.
    const complet = { email: connu.email ?? email, telephone: connu.telephone ?? telephone };
    if (complet.email !== connu.email || complet.telephone !== connu.telephone) {
      await tx.update(visiteurs).set(complet).where(eq(visiteurs.id, connu.id));
      await noter(tx, caveId, "visiteur", connu.id, "modifie");
    }
    return { id: connu.id, ...ecartDeNom(connu.nom) };
  }
  const [v] = await tx.insert(visiteurs).values({ caveId, nom: s.nom.trim(), email, telephone, langue }).returning({ id: visiteurs.id });
  await noter(tx, caveId, "visiteur", v.id, "cree");
  return { id: v.id };
}

/** Le visiteur de la cave qui a cet e-mail, sinon ce téléphone. */
async function trouverParContact(tx: Transaction, email: string | null, telephone: string | null) {
  for (const ou of [email && eq(visiteurs.email, email), telephone && eq(visiteurs.telephone, telephone)]) {
    if (!ou) continue;
    const [v] = await tx.select().from(visiteurs).where(ou).limit(1);
    if (v) return v;
  }
  return null;
}

/**
 * E3.1 — Le visiteur déjà connu de la cave pour ce téléphone ou cet e-mail : la saisie reprend sa langue
 * (règle transverse « langue mémorisée à la première réservation »). Jamais par le nom seul.
 */
export function visiteurParContact(caveId: string, contact: string, b?: Base): Promise<{ id: string; nom: string; email: string | null; langue: Langue } | null> {
  const { email, telephone } = normaliserContact(contact);
  // Un numéro à moitié tapé ne désigne personne : on attend au moins un numéro suisse complet sans indicatif.
  const telephoneComplet = telephone && telephone.replace(/\D/g, "").length >= CHIFFRES_TELEPHONE_MIN ? telephone : null;
  if (!email && !telephoneComplet) return Promise.resolve(null);
  return avecCave(caveId, (tx) => trouverParContact(tx, email, telephoneComplet), b);
}

export type DoublonPossible = {
  email: string | null;
  nom: string;
  langue: Langue;
  reservations: { id: string; offreId: string; titreOffre: string; heure: string; personnes: number }[];
};

/**
 * 5.9 — Avant d'enregistrer : ce visiteur (retrouvé par son e-mail ou son téléphone, jamais par le nom seul)
 * a-t-il déjà une réservation ce jour-là ? Sert à prévenir d'un doublon. `null` : visiteur inconnu. Lecture seule.
 */
export async function doublonsPossibles(caveId: string, contact: string, date: string, b?: Base): Promise<DoublonPossible | null> {
  if (!estDateLocale(date)) return null;
  const v = await visiteurParContact(caveId, contact, b);
  if (!v) return null;
  const lignes = await avecCave(
    caveId,
    async (tx) => {
      const l = await tx
        .select({ id: reservations.id, offreId: reservations.offreId, heure: reservations.heure, adultes: reservations.adultes, enfants: reservations.enfants })
        .from(reservations)
        .where(and(eq(reservations.visiteurId, v.id), eq(reservations.date, date), peutEncoreVenir))
        .orderBy(asc(reservations.heure));
      const t = l.length ? await titres(tx) : new Map<string, string>();
      return l.map((r) => ({ id: r.id, offreId: r.offreId, titreOffre: t.get(r.offreId) ?? "Sans titre", heure: r.heure, personnes: r.adultes + r.enfants }));
    },
    b,
  );
  return { nom: v.nom, email: v.email, langue: v.langue, reservations: lignes };
}

/**
 * `deja` : un premier envoi de la même saisie l'avait créée, sa réponse s'est perdue (réseau coupé).
 * `nomFiche` : le contact est celui d'un visiteur connu sous un autre nom que celui tapé ; la réservation est au nom de sa fiche.
 */
export type ReservationCreee = { id: string; numero: number; deja?: true; nomFiche?: string };

/** E3.1 — Saisie par la cave. Confirmée d'emblée, sauf offre sur devis : demande à chiffrer (E3.8). */
export function creerReservation(
  cave: Cave,
  s: NouvelleReservation,
  maintenant: Date,
  b?: Base,
  /** Ce qui se verrouille avant l'offre, et ce qui s'écrit avec la réservation (la demande d'où elle vient). */
  avec?: (tx: Transaction) => Promise<((reservationId: string) => Promise<void>) | undefined>,
): Promise<ReservationCreee> {
  const refus = verifierSaisie(s) ?? refusContact(s.contact);
  if (refus) return Promise.reject(new SaisieReservationRefusee(refus));
  return avecCave(
    cave.id,
    async (tx) => {
      const suite = await avec?.(tx);
      const creee = await creerDans(tx, cave, s, maintenant);
      await suite?.(creee.id);
      return creee;
    },
    b,
  );
}

/** Un double envoi attend le résultat initial avant tout contrôle des places ou du plafond. */
export async function soumissionPrecedente(tx: Transaction, caveId: string, cle: string) {
  await verrouiller(tx, "soumission", caveId + ":" + cle.toLowerCase());
  const [r] = await tx.select({
    id: reservations.id, numero: reservations.numero, jeton: reservations.jeton, issue: reservations.issueSoumission,
  }).from(reservations).where(and(eq(reservations.caveId, caveId), eq(reservations.cleSoumission, cle)));
  return r;
}

/** Refuse si la réservation déjà enregistrée n'est pas celle de la saisie (autre visiteur, jour, heure ou offre) : rien ne se perd en silence. */
async function memeVisite(tx: Transaction, id: string, s: NouvelleReservation) {
  const [r] = await tx
    .select({ creation: journal.details, offreId: reservations.offreId, date: reservations.date, heure: reservations.heure, visiteurId: visiteurs.id, nom: visiteurs.nom, email: visiteurs.email, telephone: visiteurs.telephone })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .leftJoin(journal, and(eq(journal.objetId, reservations.id), eq(journal.objet, "reservation"), inArray(journal.action, ["creee", "demande_creee"])))
    .where(eq(reservations.id, id))
    .limit(1);
  // Un collègue a pu déplacer la visite depuis : on compare à ce qui avait été envoyé, pas à ce qu'elle est devenue.
  const envoye = { offreId: r.offreId, date: r.date, heure: r.heure, ...(r.creation as { saisie?: Pick<NouvelleReservation, "offreId" | "date" | "heure"> } | null)?.saisie };
  const { email, telephone } = normaliserContact(s.contact);
  // Le nom seul ne suffit pas si les coordonnées se contredisent : deux « Jean Rey » sont deux visiteurs.
  const autreContact = (!!email && !!r.email && email !== r.email) || (!!telephone && !!r.telephone && telephone !== r.telephone);
  const memeVisiteur = s.visiteurId
    ? s.visiteurId === r.visiteurId
    : (!!email && email === r.email) || (!!telephone && telephone === r.telephone) || (!autreContact && sansAccents(s.nom.trim()) === sansAccents(r.nom));
  if (memeVisiteur && envoye.offreId === s.offreId && envoye.date === s.date && envoye.heure === s.heure) return;
  throw new PremierEnvoiArrive(MESSAGES_RESERVATION.premierEnvoi.replace("{visite}", `${r.nom}, ${premierDuMois(libelleJour(r.date))}, ${r.heure}`), id);
}

/** La réservation écrite dans la transaction de l'appelant (une demande inscrite, par exemple). La saisie est déjà vérifiée. */
export async function creerDans(tx: Transaction, cave: Cave, s: NouvelleReservation, maintenant: Date): Promise<ReservationCreee> {
  if (s.cleSoumission !== undefined) {
    if (!estUuid(s.cleSoumission)) refuser(MESSAGES_RESERVATION.action);
    const precedente = await soumissionPrecedente(tx, cave.id, s.cleSoumission);
    if (precedente) {
      await memeVisite(tx, precedente.id, s);
      return { id: precedente.id, numero: precedente.numero, deja: true };
    }
  }
  const o = await offreVerrouillee(tx, s.offreId);
  const { forcee, fermetureEtDepassement } = await controlerPlace(tx, cave, o, s.date, s.heure, s.adultes + s.enfants, s.forcer, maintenant, { passeConfirme: s.passeConfirme, heureLibre: s.heureLibre });
  const langue = s.langue as Langue;
  const voulues = s.options.map(c => ({ ...c, quantite: quantiteOption(c.quantite, s.adultes + s.enfants) })).filter((c) => c.quantite > 0);
  const options = await optionsChoisies(tx, o.id, voulues);
  // L'offre a été enregistrée pendant l'appel : jamais de réservation amputée en silence, comme en ligne.
  if (options.length < voulues.length) refuser(MESSAGES_RESERVATION.options);
  const montantCentimes = montantReservation(o, s.adultes, s.enfants, options);
  // Le prix annoncé au téléphone est celui de l'écran : s'il a changé depuis, la cave le voit avant d'enregistrer.
  if (s.montantAffiche !== undefined && s.montantAffiche !== montantCentimes) refuser(MESSAGES_RESERVATION.prixChange);
  const surDevis = o.modePrix === "sur_devis";
  const { id: visiteurId, nomFiche } = await visiteurPour(tx, cave.id, s, langue);
  const [r] = await tx
    .insert(reservations)
    .values({
      caveId: cave.id,
      offreId: o.id,
      annulationGratuiteHeures: o.annulationGratuiteHeures,
      cleSoumission: s.cleSoumission,
      visiteurId,
      date: s.date,
      heure: s.heure,
      adultes: s.adultes,
      enfants: s.enfants,
      langue,
      canal: s.canal as Canal,
      statut: surDevis ? "demandee" : "confirmee",
      devis: surDevis ? "a_chiffrer" : null,
      remarques: s.remarques.trim(),
      options,
      montantCentimes,
      forcee,
      tenueJusquAu: surDevis ? new Date(maintenant.getTime() + cave.demandeDelaiHeures * HEURE_MS) : null,
    })
    .returning();
  await noter(tx, cave.id, "reservation", r.id, surDevis ? "demande_creee" : "creee", { canal: s.canal, forcee, fermetureEtDepassement, ...(s.marque && { marque: s.marque }), saisie: { offreId: s.offreId, date: s.date, heure: s.heure } });
  if (!surDevis && s.marque !== "reprise" && instantDepuis(s.date, s.heure)! > maintenant) await prevenir(tx, cave.id, r, "confirmation");
  return { id: r.id, numero: r.numero, ...(nomFiche && { nomFiche }) };
}

export async function optionsChoisies(tx: Transaction, offreId: string, choix: NouvelleReservation["options"]): Promise<OptionReservee[]> {
  const voulues = choix.filter((c) => c.quantite > 0 && estUuid(c.optionId));
  if (!voulues.length) return [];
  const lignes = await tx.select().from(offreOptions).where(and(eq(offreOptions.offreId, offreId), inArray(offreOptions.id, voulues.map((c) => c.optionId))));
  return lignes
    .sort((a, b) => a.position - b.position)
    .map((l) => ({ nom: l.nom, prixCentimes: l.prixCentimes, quantite: Math.floor(voulues.find((c) => c.optionId === l.id)!.quantite) }));
}

export async function reservationDeLaCave(tx: Transaction, id: string, version?: string): Promise<Ligne> {
  if (!estUuid(id)) refuser(MESSAGES_RESERVATION.introuvable);
  const [r] = await tx.select().from(reservations).where(eq(reservations.id, id)).for("update");
  if (!r) refuser(MESSAGES_RESERVATION.introuvable);
  if (version !== undefined && version !== r.modifieeLe.toISOString()) refuser(MESSAGES_RESERVATION.perimee);
  return r;
}

function prochaineVersion(r: Ligne) {
  return new Date(Math.max(Date.now(), r.modifieeLe.getTime() + 1));
}

function exigerAction(r: Ligne, action: Action, aujourdhui: string) {
  if (!actionsPossibles(r, aujourdhui).includes(action)) refuser(MESSAGES_RESERVATION.action);
}

/** Les écritures qui changent un statut : même forme pour toutes. */
function changerStatut<T>(caveId: string, id: string, fn: (tx: Transaction, r: Ligne) => Promise<T>, b?: Base, version?: string): Promise<T> {
  return avecCave(caveId, async (tx) => fn(tx, await reservationDeLaCave(tx, id, version)), b);
}

/** Valider une demande (offre « je valide chaque demande »). Rend l'e-mail du visiteur, pour dire à la cave s'il est prévenu. */
export function confirmerDemande(caveId: string, id: string, b?: Base, version?: string): Promise<string | null> {
  return changerStatut(
    caveId,
    id,
    async (tx, r) => {
      exigerAction(r, "confirmer", dateLocale(new Date()));
      await tx.update(reservations).set({ statut: "confirmee", vueLe: r.vueLe ?? new Date(), modifieeLe: prochaineVersion(r) }).where(eq(reservations.id, id)); // confirmée depuis la liste : la cave l'a vue
      await noter(tx, caveId, "reservation", id, "confirmee");
      return prevenir(tx, caveId, r, "confirmation");
    },
    b,
    version,
  );
}

/** E3.7 — Annuler (ou refuser une demande), avec un motif ; le visiteur est prévenu. */
export function annulerReservation(caveId: string, id: string, motif: string, mot: string, b?: Base, maintenant = new Date(), version?: string): Promise<void> {
  if (!motif.trim()) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.motif));
  return changerStatut(
    caveId,
    id,
    async (tx, r) => {
      const refus = r.statut === "demandee";
      exigerAction(r, refus ? "refuser" : "annuler", dateLocale(maintenant));
      const statut: StatutReservation = motif === MOTIF_VISITEUR ? "annulee_visiteur" : "annulee_cave";
      await tx.update(reservations).set({ statut, motifAnnulation: motif.trim(), modifieeLe: maintenant }).where(eq(reservations.id, id));
      const erreur = motif.trim() === MOTIF_ERREUR;
      // E8.3 — Le remboursement part avec l'annulation : intégral par la cave, selon les conditions si le visiteur l'a demandé.
      const [c] = await tx.select({ id: caves.id, demonstration: caves.demonstration, paiementCompteReel: caves.paiementCompteReel, paiementCompte: caves.paiementCompte, paiementPret: caves.paiementPret }).from(caves).where(eq(caves.id, caveId));
      await abandonnerEnAttente(tx, id);
      const rembourse = await rembourserALAnnulation(tx, c, r, statut === "annulee_visiteur" ? "visiteur" : "cave", maintenant);
      await noter(tx, caveId, "reservation", id, refus ? "refusee" : "annulee", { motif: motif.trim(), mot: erreur ? "" : mot.trim(), ...(erreur && { sansMessage: true }), ...(rembourse && { rembourseCentimes: rembourse.rembourseCentimes }) });
      // D-068 : une erreur de la cave ne devient jamais un message au visiteur.
      // Un paiement jamais fait : le visiteur n'a reçu aucune confirmation, on ne lui annonce pas d'annulation.
      if (!erreur && r.statut !== "a_payer") await prevenir(tx, caveId, r, "annulation", { motif: motif.trim(), mot: mot.trim(), ...(refus && (statut === "annulee_cave" ? { refus: true } : { retrait: true })), ...rembourse });
      // Mais de l'argent rendu se dit toujours : le visiteur a bien payé (campagne secrétaire E6 à E8).
      if (erreur && rembourse) await prevenir(tx, caveId, r, "remboursement", { montantCentimes: rembourse.rembourseCentimes, remboursementId: rembourse.remboursementId });
    },
    b,
    version,
  );
}

/** E3.8 — Répondre à une demande sur devis avec un prix par personne. */
export function chiffrerDemande(caveId: string, id: string, prixCentimes: number, b?: Base, version?: string): Promise<void> {
  if (!Number.isInteger(prixCentimes) || prixCentimes <= 0 || prixCentimes > PRIX_MAX_CENTIMES) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.prix));
  return avecCave(
    caveId,
    async (tx) => {
      const r = await reservationDeLaCave(tx, id);
      const perimee = version !== undefined && version !== r.modifieeLe.toISOString();
      // Le même prix, renvoyé après une coupure (D-198) : il est déjà noté, le visiteur n'est pas prévenu deux fois.
      if (perimee && r.statut === "demandee" && r.devis === "envoye" && r.prixDevisCentimes === prixCentimes) return;
      if (perimee) refuser(MESSAGES_RESERVATION.perimee);
      exigerAction(r, "chiffrer", dateLocale(new Date()));
      const [o] = await tx.select().from(offres).where(eq(offres.id, r.offreId));
      const montant = montantReservation(o, r.adultes, r.enfants, r.options as OptionReservee[], prixCentimes);
      if (montant === null || montant > MONTANT_MAX_CENTIMES) refuser(MESSAGES_RESERVATION.prix);
      await tx
        .update(reservations)
        .set({ devis: "envoye", prixDevisCentimes: prixCentimes, montantCentimes: montant, modifieeLe: prochaineVersion(r) })
        .where(eq(reservations.id, id));
      await noter(tx, caveId, "reservation", id, "devis_envoye", { prixCentimes });
      await prevenir(tx, caveId, r, "devis", { prixCentimes, montantCentimes: montant });
    },
    b,
  );
}

/** E3.8 — Le visiteur a accepté le prix (dit à la cave par téléphone ou e-mail ; son lien viendra avec E4). */
export function accepterDevis(caveId: string, id: string, b?: Base, version?: string): Promise<void> {
  return changerStatut(
    caveId,
    id,
    async (tx, r) => {
      exigerAction(r, "accepter", dateLocale(new Date()));
      await tx.update(reservations).set({ statut: "confirmee", devis: "accepte", modifieeLe: prochaineVersion(r) }).where(eq(reservations.id, id));
      await noter(tx, caveId, "reservation", id, "devis_accepte", {}, "visiteur");
      await prevenir(tx, caveId, r, "confirmation");
    },
    b,
    version,
  );
}

/** E3.3 — Venue ou absente, à partir du jour de la visite. */
export function marquerPresence(caveId: string, id: string, statut: "venue" | "absente" | "confirmee", aujourdhui: string, b?: Base, version?: string): Promise<void> {
  return changerStatut(
    caveId,
    id,
    async (tx, r) => {
      if (statut === "confirmee") {
        if (r.date !== aujourdhui || (r.statut !== "venue" && r.statut !== "absente")) refuser(MESSAGES_RESERVATION.action);
      } else exigerAction(r, statut, aujourdhui);
      await tx.update(reservations).set({ statut, modifieeLe: prochaineVersion(r) }).where(eq(reservations.id, id));
      await noter(tx, caveId, "reservation", id, statut === "confirmee" ? "pointage_annule" : statut);
    },
    b,
    version,
  );
}

/** Rien n'a bougé ; modifiée, sans message au visiteur ; modifiée, et le visiteur doit l'apprendre (par message, ou par la cave s'il n'a pas d'e-mail). */
export type SuiteModification = "inchangee" | "modifiee" | "a_prevenir";

/** E3.6 — Modifier date, heure, personnes, remarque, avec contrôle des places. Le visiteur est prévenu si la visite change. */
export function modifierReservation(
  cave: Cave,
  idOuJeton: string,
  changement: ChangementReservation | Pick<ChangementReservation, "date" | "heure" | "version"> | { parVisiteur: true; heure: string },
  maintenant: Date,
  b?: Base,
  action = "modifiee",
): Promise<SuiteModification> {
  return avecCave(
    cave.id,
    async (tx) => {
      const parVisiteur = "parVisiteur" in changement;
      const par = parVisiteur ? "visiteur" : "cave";
      const r = parVisiteur
        ? (await parJeton(tx, idOuJeton, true)) ?? refuser(MESSAGES_RESERVATION.introuvable)
        : await reservationDeLaCave(tx, idOuJeton, changement.version);
      const id = r.id;
      if (parVisiteur && (r.heure === changement.heure || etatLien(r, r.annulationGratuiteHeures, maintenant) !== "modifiable")) refuser(MESSAGES_RESERVATION.action);
      // Le déplacement reprend le groupe sous le même verrou, sans seconde transaction.
      const c: ChangementReservation = !parVisiteur && "adultes" in changement ? changement : {
        date: parVisiteur ? r.date : changement.date, heure: changement.heure,
        adultes: r.adultes, enfants: r.enfants, remarques: r.remarques, forcer: false, heureLibre: true,
      };
      if (!Number.isInteger(c.adultes) || c.adultes < 1) refuser(MESSAGES_RESERVATION.adultes);
      if (!Number.isInteger(c.enfants) || c.enfants < 0) refuser(MESSAGES_RESERVATION.enfants);
      const peutModifier = r.statut === "demandee" || actionsPossibles(r, dateLocale(maintenant)).includes("modifier");
      if (!peutModifier || (instantDepuis(r.date, r.heure) ?? maintenant) <= maintenant) refuser(MESSAGES_RESERVATION.action);
      const o = await offreVerrouillee(tx, r.offreId);
      const avant = r.adultes + r.enfants;
      const apres = c.adultes + c.enfants;
      const deplacee = r.date !== c.date || r.heure !== c.heure;
      const { forcee, fermetureEtDepassement } = deplacee || apres > avant
        // Sans déplacement, l'heure notée reste acceptée, même hors de la grille.
        ? await controlerPlace(tx, cave, o, c.date, c.heure, apres, c.forcer, maintenant, { exclure: id, parVisiteur, heureLibre: c.heureLibre || !deplacee })
        : { forcee: false, fermetureEtDepassement: false };
      const changements: string[] = [];
      if (deplacee) changements.push(`déplacée au ${libelleJour(c.date, { debutDePhrase: false })}, ${c.heure}`);
      if (apres !== avant) changements.push(`passée de ${avant} à ${apres} personnes`);
      if (r.remarques !== c.remarques.trim()) changements.push("remarque modifiée");
      if (avant === apres && c.adultes !== r.adultes) changements.push("adultes et enfants modifiés");
      let options = r.options as OptionReservee[];
      let optionsModifiees = false;
      if (c.options?.length) {
        const catalogue = await tx.select().from(offreOptions).where(eq(offreOptions.offreId, o.id)).orderBy(asc(offreOptions.position));
        const quantites = new Map(c.options.map(x => [x.optionId, x.quantite]));
        const choix = optionsEdition(catalogue, options);
        if (c.options.some(x => !Number.isInteger(x.quantite) || !choix.some(o => o.id === x.optionId))) refuser(MESSAGES_RESERVATION.perimee);
        // Seule une quantité explicitement modifiée remplace la ligne vendue.
        for (const o of choix) {
          if (!quantites.has(o.id)) continue;
          const quantite = quantiteOption(quantites.get(o.id)!, apres);
          if (o.quantite !== quantite) optionsModifiees = true;
          o.quantite = quantite;
        }
        if (optionsModifiees) {
          changements.push("options modifiées");
          options = choix.filter(o => o.quantite > 0).map(({ nom, prixCentimes, quantite }) => ({ nom, prixCentimes, quantite }));
        }
      }
      if (!changements.length) return "inchangee";
      const tarifChange = c.adultes !== r.adultes || c.enfants !== r.enfants || optionsModifiees;
      const montant = tarifChange ? montantReservation(o, c.adultes, c.enfants, options, r.prixDevisCentimes) : r.montantCentimes;
      if (r.montantCentimes !== null && montant === null) refuser(MESSAGES_RESERVATION.surDevis);
      if (c.montantAffiche !== undefined && c.montantAffiche !== montant) refuser(MESSAGES_RESERVATION.perimee);
      await tx
        .update(reservations)
        .set({ ...(optionsModifiees && { options }), date: c.date, heure: c.heure, adultes: c.adultes, enfants: c.enfants, remarques: c.remarques.trim(), montantCentimes: montant, forcee: r.forcee || forcee, modifieeLe: prochaineVersion(r) })
        .where(eq(reservations.id, id));
      await noter(tx, cave.id, "reservation", id, action, { changements, forcee, fermetureEtDepassement }, par);
      const modification = { de: r.date, vers: c.date, heureAvant: r.heure, heure: c.heure, personnesAvant: avant, personnes: apres };
      const aPrevenir = (deplacee || apres !== avant) && r.statut === "confirmee";
      if (aPrevenir) {
        await prevenir(tx, cave.id, r, "modification", modification);
      }
      // E4.4 — La cave est alertée de ce qu'elle n'a pas fait elle-même.
      if (par !== "cave") await alerterCave(tx, cave.id, id, "modification", { changements, ...modification });
      return aPrevenir ? "a_prevenir" : "modifiee";
    },
    b,
  );
}

/** Glisser une réservation dans l'agenda (D-062) : même personnes, autre créneau ou heure libre, jamais forcé. */
export async function deplacerReservation(cave: Cave, id: string, date: string, heure: string, maintenant: Date, b?: Base, version?: string): Promise<void> {
  await modifierReservation(cave, id, { version, date, heure }, maintenant, b, "deplacee");
}

/**
 * E4.7 — Une personne de la cave a ouvert la fiche. Écrit une seule fois : la première date reste.
 * `modifieeLe` ne bouge pas : ouvrir une fiche ne périme pas le formulaire d'un collègue. Rend `true` si la marque vient d'être posée.
 */
export function marquerVue(caveId: string, id: string, b?: Base): Promise<boolean> {
  if (!estUuid(id)) return Promise.resolve(false);
  return avecCave(
    caveId,
    async (tx) => {
      const [r] = await tx
        .update(reservations)
        .set({ vueLe: new Date() })
        .where(and(eq(reservations.id, id), isNull(reservations.vueLe), eq(reservations.canal, "site"), ne(reservations.statut, "a_payer")))
        .returning({ id: reservations.id });
      return !!r;
    },
    b,
  );
}

/* ---------- Lecture ---------- */

export type LigneReservation = {
  modifieeLe: Date;
  id: string;
  numero: number;
  offreId: string;
  titreOffre: string;
  date: string;
  heure: string;
  debut: Date;
  adultes: number;
  enfants: number;
  langue: Langue;
  canal: Canal;
  statut: StatutReservation;
  tenueJusquAu: Date | null;
  devis: EtatDevis | null;
  remarques: string;
  /** E7.3 — La note après la visite (fiche du visiteur). */
  noteApres: string;
  montantCentimes: number | null;
  /** E8 — Payé en ligne, remboursements déduits (la liste le montre sans ouvrir la fiche). */
  payeCentimes: number;
  vueLe: Date | null;
  visiteurId: string;
  nom: string;
};

const colonnesListe = {
  modifieeLe: reservations.modifieeLe,
  id: reservations.id,
  numero: reservations.numero,
  offreId: reservations.offreId,
  date: reservations.date,
  heure: reservations.heure,
  adultes: reservations.adultes,
  enfants: reservations.enfants,
  langue: reservations.langue,
  canal: reservations.canal,
  statut: reservations.statut,
  tenueJusquAu: reservations.tenueJusquAu,
  devis: reservations.devis,
  remarques: reservations.remarques,
  noteApres: reservations.noteApres,
  montantCentimes: reservations.montantCentimes,
  // Une sous-requête par ligne, dans la même requête (pas d'aller-retour de plus) ; la RLS s'y applique aussi.
  // Comme `payeNet` : un remboursement en route compte déjà (audit n° 5).
  payeCentimes: sql<number>`coalesce((select sum(case when p.sens = 'encaissement' then p.montant_centimes else -p.montant_centimes end) from paiements p where p.reservation_id = ${reservations.id} and (p.etat = 'reussi' or (p.sens = 'remboursement' and p.etat = 'en_attente'))), 0)::int`,
  vueLe: reservations.vueLe,
  visiteurId: reservations.visiteurId,
  nom: visiteurs.nom,
};

/** Les titres des offres, en français (langue de la cave), en une requête. */
async function titres(tx: Transaction): Promise<Map<string, string>> {
  const t = await tx.select({ id: offreTextes.offreId, titre: offreTextes.titre }).from(offreTextes).where(eq(offreTextes.langue, LANGUE_DE_SAISIE));
  return new Map(t.map((x) => [x.id, x.titre]));
}

function enLigne(r: Omit<LigneReservation, "titreOffre" | "debut">, t: Map<string, string>): LigneReservation {
  return { ...r, titreOffre: t.get(r.offreId) ?? "Sans titre", debut: instantDepuis(r.date, r.heure) ?? new Date(`${r.date}T00:00:00Z`) };
}

/** La colonne en minuscules et sans accents, comparée au texte cherché passé par `sansAccents`. */
const sansAccentsSql = (colonne: AnyColumn) => sql`translate(lower(${colonne}), ${LETTRES_ACCENTUEES.avec}, ${LETTRES_ACCENTUEES.sans})`;
const contient = (colonne: AnyColumn, t: string) => sql`${sansAccentsSql(colonne)} like ${`%${sansAccents(t).replace(/[\\%_]/g, "\\$&")}%`}`;

function filtreTexte(q: string): SQL | undefined {
  const t = q.trim();
  if (!t) return undefined;
  const motif = `%${t}%`;
  const conditions = [contient(visiteurs.nom, t), ilike(visiteurs.email, motif), contient(reservations.remarques, t), ilike(visiteurs.telephone, motif)];
  const chiffres = t.replace(/\D/g, "");
  if (chiffres.length >= 4 && /^[+()\d .-]+$/.test(t)) conditions.push(sql`regexp_replace(${visiteurs.telephone}, '[^0-9]', '', 'g') like ${"%" + chiffres + "%"}`);
  const tel = normaliserContact(t).telephone;
  if (tel && tel.replace(/\D/g, "").length >= 4) conditions.push(ilike(visiteurs.telephone, `%${tel.replace(/^\+41/, "")}%`));
  if (/^\d+$/.test(t) && Number(t) <= 2_147_483_647) conditions.push(eq(reservations.numero, Number(t)));
  return or(...conditions);
}

async function lignesFiltrees(tx: Transaction, f: { filtre: Filtre; q?: string; offreId?: string; date?: string }, maintenant: Date) {
  const ou = [filtreTexte(f.q ?? "")];
  if (f.offreId && estUuid(f.offreId)) ou.push(eq(reservations.offreId, f.offreId));
  if (f.date && estDateLocale(f.date)) ou.push(eq(reservations.date, f.date));
  const lignes = await tx
    .select(colonnesListe)
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(and(...ou))
    .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.creeeLe));
  const t = await titres(tx);
  return {
    lignes: lignes
      .map((l) => enLigne(l, t))
      .filter((l) => filtrer(f.filtre, l, maintenant))
      .slice(0, LIMITE_LISTE),
    titres: t,
  };
}

/** E6.8 — Pour l'assistant : les réservations d'une période, ou celle d'un numéro. Les annulées seulement si on les demande. */
export function reservationsEntre(caveId: string, f: { du?: string; au?: string; q?: string; numero?: number; annulees?: boolean }, b?: Base): Promise<LigneReservation[]> {
  return avecCave(
    caveId,
    async (tx) => {
      const lignes = await tx
        .select(colonnesListe)
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(
          and(
            filtreTexte(f.q ?? ""),
            f.du ? gte(reservations.date, f.du) : undefined,
            f.au ? lte(reservations.date, f.au) : undefined,
            f.numero ? eq(reservations.numero, f.numero) : undefined,
            // Un paiement en ligne abandonné ne tient plus sa place : ce n'est plus une visite, comme dans l'agenda.
            f.annulees ? undefined : quiCompte,
          ),
        )
        .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.creeeLe));
      if (!lignes.length) return [];
      const t = await titres(tx);
      return lignes.map((l) => enLigne(l, t));
    },
    b,
  );
}

/** L'écran « Réservations » : la liste, les compteurs et les offres du filtre, en une transaction. */
export function chargerListe(
  caveId: string,
  f: { filtre: Filtre; q?: string; offreId?: string; date?: string },
  maintenant: Date,
  aujourdhui: string,
  b?: Base,
): Promise<{ lignes: LigneReservation[]; aTraiter: number; aVenir: number; offres: { id: string; titre: string }[] }> {
  return avecCave(
    caveId,
    async (tx) => {
      const { lignes, titres: t } = await lignesFiltrees(tx, f, maintenant);
      const prochaines = await tx
        .select({ statut: reservations.statut, tenueJusquAu: reservations.tenueJusquAu, date: reservations.date, heure: reservations.heure })
        .from(reservations)
        .where(or(eq(reservations.statut, "demandee"), sql`${reservations.date} >= ${aujourdhui}`));
      const avecDebut = prochaines.map((r) => ({ statut: r.statut, tenueJusquAu: r.tenueJusquAu, debut: instantDepuis(r.date, r.heure) ?? maintenant }));
      const ids = await tx.select({ id: offres.id }).from(offres).orderBy(asc(offres.creeeLe));
      return {
        lignes,
        aTraiter: avecDebut.filter((r) => filtrer("traiter", r, maintenant)).length,
        aVenir: avecDebut.filter((r) => filtrer("avenir", r, maintenant)).length,
        offres: ids.map((o) => ({ id: o.id, titre: t.get(o.id) ?? "Sans titre" })),
      };
    },
    b,
  );
}

/** `qui` : le nom de la personne connectée qui a agi pour la cave (D-075), sans son adresse. */
export type Historique = { le: Date; libelle: string; par: Acteur; qui: string | null };
export type MessagePrepare = {
  id: string;
  type: TypeMessage;
  langue: Langue;
  details: Record<string, unknown>;
  creeLe: Date;
  envoyeLe: Date | null;
  etat: EtatEnvoi;
  destinataire: string | null;
  erreur: string | null;
};
export type VisiteurEnBase = typeof visiteurs.$inferSelect;
export type FicheReservation = Ligne & {
  devisVisiteur?: Pick<DonneesMessage, "offreTitre" | "lieu" | "modele" | "options">;
  titreOffre: string;
  offre: typeof offres.$inferSelect;
  visiteur: VisiteurEnBase;
  nbReservationsVisiteur: number;
  historique: Historique[];
  messages: MessagePrepare[];
  /** E4.4, E5 — Les alertes à la cave pour cette réservation (en mode essai, rien ne part). */
  alertes: { id: string; sujet: string | null; etat: EtatEnvoi; creeLe: Date; envoyeLe: Date | null }[];
  /** E8 — Les mouvements d'argent (encaissements, remboursements), dans l'ordre. */
  paiements: (typeof paiements.$inferSelect)[];
};

/** E3.3 à E3.5 — La fiche d'une réservation, en une transaction. */
export async function lireReservation(caveId: string, id: string, b?: Base, adresseCave?: string): Promise<FicheReservation | null> {
  if (!estUuid(id)) return null;
  return avecCave(
    caveId,
    async (tx) => {
      const [r] = await tx.select().from(reservations).where(eq(reservations.id, id));
      if (!r) return null;
      const [o] = await tx.select().from(offres).where(eq(offres.id, r.offreId));
      const [v] = await tx.select().from(visiteurs).where(eq(visiteurs.id, r.visiteurId));
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(reservations).where(eq(reservations.visiteurId, r.visiteurId));
      const apercu = adresseCave !== undefined && r.statut === "demandee" && !!r.devis && !!v.email;
      const textes = await tx.select().from(offreTextes).where(and(eq(offreTextes.offreId, r.offreId),
        inArray(offreTextes.langue, apercu ? [LANGUE_DE_SAISIE, r.langue] : [LANGUE_DE_SAISIE])));
      const t = textes.find(x => x.langue === LANGUE_DE_SAISIE);
      let devisVisiteur: FicheReservation["devisVisiteur"];
      if (apercu) {
        const prises = r.options as OptionReservee[];
        const [modele] = await tx.select({ sujet: modelesMessages.sujet, texte: modelesMessages.texte }).from(modelesMessages)
          .where(and(eq(modelesMessages.type, "devis"), eq(modelesMessages.langue, r.langue)));
        devisVisiteur = {
          modele,
          offreTitre: textes.find(x => x.langue === r.langue && (x.etat === "relu" || r.langue === LANGUE_DE_SAISIE))?.titre.trim() || null,
          lieu: lieuDans({ lieu: o.lieu, textes }, r.langue, adresseCave),
          options: optionsReserveesDans({ options: prises.length ? await tx.select().from(offreOptions).where(eq(offreOptions.offreId, r.offreId)).orderBy(asc(offreOptions.position)) : [], textes }, prises, r.langue),
        };
      }
      const j = await tx
        .select()
        .from(journal)
        .where(and(eq(journal.objet, "reservation"), eq(journal.objetId, id)))
        .orderBy(asc(journal.le), asc(journal.id));
      const m = await tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, id)).orderBy(asc(messagesVisiteur.creeLe));
      const a = await tx
        .select({ id: messagesCave.id, sujet: messagesCave.sujet, etat: messagesCave.etat, creeLe: messagesCave.creeLe, envoyeLe: messagesCave.envoyeLe })
        .from(messagesCave)
        .where(eq(messagesCave.reservationId, id))
        .orderBy(asc(messagesCave.creeLe));
      const p = await tx.select().from(paiements).where(eq(paiements.reservationId, id)).orderBy(asc(paiements.creeLe));
      return {
        devisVisiteur,
        alertes: a,
        paiements: p,
        ...r,
        titreOffre: t?.titre ?? "Sans titre",
        offre: o,
        visiteur: v,
        nbReservationsVisiteur: n,
        historique: j.map((x) => {
          const d = x.details as Record<string, unknown>;
          return { le: x.le, libelle: libelleHistorique(x.action, d), par: (d.par as Acteur) ?? "cave", qui: x.auteur ? x.auteur.replace(/\s*<[^>]*>$/, "").trim() || null : null };
        }),
        messages: m.map((x) => ({
          id: x.id,
          type: x.type,
          langue: x.langue,
          details: x.details as Record<string, unknown>,
          creeLe: x.creeLe,
          envoyeLe: x.envoyeLe,
          etat: x.etat,
          destinataire: x.destinataire,
          erreur: x.erreur,
        })),
      };
    },
    b,
  );
}

/* ---------- Visiteurs (E3.5) ---------- */

export type LigneVisiteur = VisiteurEnBase & { nbReservations: number; derniere: string | null };

export function listerVisiteurs(caveId: string, q: string, b?: Base): Promise<LigneVisiteur[]> {
  return avecCave(
    caveId,
    async (tx) => {
      const t = q.trim();
      const motif = `%${t}%`;
      const lignes = await tx
        .select()
        .from(visiteurs)
        .where(t ? or(contient(visiteurs.nom, t), ilike(visiteurs.email, motif), ilike(visiteurs.telephone, motif)) : undefined)
        .orderBy(asc(visiteurs.nom))
        .limit(LIMITE_LISTE);
      if (!lignes.length) return [];
      const stats = await tx
        .select({ id: reservations.visiteurId, n: sql<number>`count(*)::int`, derniere: sql<string | null>`(max(${reservations.date}) filter (where ${quiCompte}))::text` })
        .from(reservations)
        .where(inArray(reservations.visiteurId, lignes.map((l) => l.id)))
        .groupBy(reservations.visiteurId);
      return lignes.map((l) => {
        const s = stats.find((x) => x.id === l.id);
        return { ...l, nbReservations: s?.n ?? 0, derniere: s?.derniere ?? null };
      });
    },
    b,
  );
}

export type FicheVisiteur = VisiteurEnBase & { reservations: LigneReservation[]; accord: { le: Date; langue: Langue } | null };

export async function lireVisiteur(caveId: string, id: string, b?: Base): Promise<FicheVisiteur | null> {
  if (!estUuid(id)) return null;
  return avecCave(
    caveId,
    async (tx) => {
      const [v] = await tx.select().from(visiteurs).where(eq(visiteurs.id, id));
      if (!v) return null;
      const l = await tx
        .select(colonnesListe)
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(eq(reservations.visiteurId, id))
        .orderBy(desc(reservations.date), desc(reservations.heure));
      const t = await titres(tx);
      // E5.7 — Le dernier accord pour les nouvelles : la cave sait à qui elle peut écrire.
      const [accord] = await tx.select({ le: accordsNouvelles.donneLe, langue: accordsNouvelles.langue }).from(accordsNouvelles).where(eq(accordsNouvelles.visiteurId, id)).orderBy(desc(accordsNouvelles.donneLe)).limit(1);
      return { ...v, reservations: l.map((x) => enLigne(x, t)), accord: accord ?? null };
    },
    b,
  );
}

/**
 * E3.5 — Corriger les coordonnées d'un visiteur. Sa langue vaut pour ses prochains messages.
 * Un nouvel e-mail remet en file ses messages non partis, si la visite est à venir. Rend leur nombre.
 */
export function modifierVisiteur(caveId: string, id: string, s: { nom: string; email: string; telephone: string; langue: string }, b?: Base, maintenant = new Date()): Promise<number> {
  if (!s.nom.trim()) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.nom));
  const email = normaliserEmail(s.email) || null;
  const refus =
    verifierSaisie({ nom: s.nom, adultes: 1, enfants: 0, langue: s.langue, canal: "telephone" }) ??
    (email?.includes("@") ? refusContact(email) : null) ??
    (email && !emailValide(email) ? MESSAGES_RESERVATION.emailIncomplet : null) ??
    refusContact(s.telephone.replaceAll("@", ""));
  if (refus) return Promise.reject(new SaisieReservationRefusee(refus));
  const { telephone } = normaliserContact(s.telephone);
  return avecCave(
    caveId,
    async (tx) => {
      if (!estUuid(id)) refuser(MESSAGES_RESERVATION.introuvable);
      const [avant] = await tx.select({ email: visiteurs.email }).from(visiteurs).where(eq(visiteurs.id, id)).for("update");
      if (!avant) refuser(MESSAGES_RESERVATION.introuvable);
      await tx.update(visiteurs).set({ nom: s.nom.trim(), email, telephone, langue: s.langue as Langue }).where(eq(visiteurs.id, id));
      await noter(tx, caveId, "visiteur", id, "modifie");
      if (!email || email === avant.email) return 0;
      const siennes = tx.select({ id: reservations.id }).from(reservations).where(eq(reservations.visiteurId, id));
      const remis = await tx
        .update(messagesVisiteur)
        // 1 et pas 0 : si l'e-mail est retiré avant l'envoi, le message reste reconnu comme déjà tenté et revient dans « À faire ».
        .set({ etat: "a_envoyer", tentatives: 1, erreur: null })
        .where(and(eq(messagesVisiteur.etat, "echec"), inArray(messagesVisiteur.reservationId, siennes), messageUtile(tx, maintenant)))
        .returning({ id: messagesVisiteur.id });
      return remis.length;
    },
    b,
  );
}
