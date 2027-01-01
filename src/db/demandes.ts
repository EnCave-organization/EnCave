/**
 * E6 — Les demandes reçues par e-mail ou WhatsApp : lire, proposer une réponse, envoyer, inscrire.
 * Les appels à l'IA se font hors transaction (D-057) ; tout ce qui s'écrit passe par `avecCave`.
 * Rien ne part sans validation de la cave, sauf le cas « automatique simple » qu'elle a activé (section 11).
 */
import { and, desc, eq, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import { caveAvecBilan, pourChaqueCave, type Bilan } from "./soir";
import { avecCave, type Base, type Transaction, estUuid } from "./client";
import { contexteDe, lireDisponibilites } from "./calendrier";
import { actualiserAgendas } from "./agendas";
import { DELAI_CREATION_MS } from "@/domaine/agendas/choix";
import { adresseApp } from "./notifications";
import { chargerOffres, type Cave, type OffreEnBase } from "./offres";
import { creerDans, creerReservation, SaisieReservationRefusee, soumissionPrecedente, type NouvelleReservation, type ReservationCreee } from "./reservations";
import { libelleJour, premierDuMois } from "@/domaine/calendrier/format";
import { MESSAGES_RESERVATION, montantReservation, STATUTS_ANNULES, verifierSaisie } from "@/domaine/reservations/regles";
import { caves, demandes, demandesIgnorees, journal, reservations, visiteurs } from "./schema";
import { enLigneDisponible } from "@/connecteurs/paiement/prestataire";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { envoyerTexte } from "@/connecteurs/whatsapp/client";
import { configWhatsApp, configWhatsAppPourCave, decisionWhatsApp, RAISON_WHATSAPP, type ConfigWhatsApp } from "@/domaine/whatsapp/regles";
import { jetonWhatsApp } from "./whatsapp";
import { ajouterJours, dateLocale, jourDeSemaine, lundiDe, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxDuJour, fermetureDu, type EtatCreneau, type OffreCalendrier } from "@/domaine/calendrier/regles";
import { AnalyseImpossible, langueRetenue, type Analyse, type Analyseur, type ContexteAnalyse } from "@/domaine/demandes/analyse";
import {
  composerReponse,
  propositionsIndisponibles,
  decider,
  ETATS_A_TRAITER,
  ETATS_OUVERTS,
  REGLAGES_ASSISTANT,
  type CanalDemande,
  type ContexteDecision,
  type CreneauPropose,
  type EtatDemande,
  type OffreDemande,
} from "@/domaine/demandes/regles";
import { TraductionReponseImpossible, type TraducteurReponse } from "@/domaine/demandes/traduction";
import { configEnvoi, configPourCave, decisionEnvoi, ERREUR_DE, ETAT_DE, redirigerEnTest, type ConfigEnvoi } from "@/domaine/notifications/regles";
import { rendreCourrielReponse } from "@/domaine/notifications/courriel-reponse";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { empreinteReponse } from "@/domaine/caves/empreinte";
import { texteDans } from "@/domaine/offres/regles";

export type Demande = typeof demandes.$inferSelect;
export class DemandeRefusee extends Error {}

/** E6.6 — Un collègue, ou le visiteur en ligne, a inscrit cette demande pendant la saisie : la cave le voit avant d'en noter une deuxième. */
export class DemandeDejaInscrite extends SaisieReservationRefusee {
  constructor(message: string, readonly reservationId: string) {
    super(message);
  }
}

const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];

const enCalendrier = (o: OffreEnBase): OffreCalendrier => ({ ...o, id: o.id });
const reservable = (o: OffreEnBase) => o.statut === "publiee" && !o.archiveeLe;

function titreEn(o: OffreEnBase, langue: Langue): string {
  const t = texteDans(o, langue);
  return (t?.etat === "relu" || langue === LANGUE_DE_SAISIE) && t?.titre.trim() ? t.titre.trim() : (texteDans(o, LANGUE_DE_SAISIE)?.titre ?? "");
}

function versDemande(o: OffreEnBase): OffreDemande {
  return {
    id: o.id,
    titre: titreEn(o, LANGUE_DE_SAISIE),
    modePrix: o.modePrix,
    prixCentimes: o.prixCentimes,
    prixEnfantCentimes: o.prixEnfantCentimes,
    personnesMin: o.personnesMin,
    personnesMax: o.personnesMax,
    confirmation: o.confirmation,
    surDemande: o.modeDisponibilite === "sur_demande",
  };
}

/** Le jour en toutes lettres pour l'IA : « mardi 2026-12-08 ». */
export function jourPourIA(d: DateLocale): string {
  return `${JOURS[jourDeSemaine(d) % 7]} ${d}`;
}

/** Tout ce qu'il faut pour lire et décider, en une transaction (offres, calendrier, places). */
async function chargerContexte(cave: Cave, maintenant: Date, b?: Base) {
  // E2.6 — L'assistant vérifie des créneaux : les agendas reliés périmés sont relus d'abord, hors transaction.
  await actualiserAgendas(cave, maintenant, DELAI_CREATION_MS, b);
  return avecCave(
    cave.id,
    async (tx) => {
      const toutes = await chargerOffres(tx);
      const dispo = await lireDisponibilites(tx);
      return { toutes, dispo };
    },
    b,
  ).then(({ toutes, dispo }) => {
    const aujourdhui = dateLocale(maintenant);
    const calc = toutes.map(enCalendrier);
    const ctx = contexteDe(cave, maintenant);
    const ouvertes = toutes.filter(reservable);
    const decision: ContexteDecision = {
      assistantActif: cave.assistantActif,
      assistantAutomatique: cave.assistantAutomatique,
      offres: ouvertes.map(versDemande),
      aujourdhui,
      dernierJour: ajouterJours(aujourdhui, cave.horizonJours),
      creneauxDu: (offreId, date) => {
        const o = toutes.find((x) => x.id === offreId);
        return o ? creneauxDuJour(enCalendrier(o), date, calc, dispo, ctx) : [];
      },
    };
    const analyse: ContexteAnalyse = {
      caveNom: cave.nom,
      aujourdhui: jourPourIA(aujourdhui),
      offres: ouvertes.map((o) => ({ id: o.id, titre: titreEn(o, LANGUE_DE_SAISIE), type: o.type, personnesMax: o.personnesMax })),
    };
    return { toutes, decision, analyse, fermetures: dispo.fermetures };
  });
}

/** E5 — Le lien qui ouvre la page de réservation sur l'offre, le mois et le nombre de personnes. */
export function lienReservation(slug: string, p: { langue: Langue; offreId: string; date: DateLocale; adultes: number; enfants: number }): string {
  const q = new URLSearchParams({ lang: p.langue, offre: p.offreId, mois: p.date.slice(0, 7), a: String(p.adultes), e: String(p.enfants) });
  return `${adresseApp()}/r/${slug}?${q}`;
}

export type Entrant = {
  canal: CanalDemande;
  expediteurNom: string;
  expediteurContact: string;
  sujet: string;
  texte: string;
  /** E6.1 — L'identifiant du message chez Meta : un même message ne s'inscrit qu'une fois. */
  idExterne?: string;
  /** Tirée par l'écran pour ce collage, elle devient l'identifiant de la demande : renvoyé après une coupure, le message ne s'inscrit qu'une fois (D-198). */
  cle?: string;
};

/** D'où vient le message : la cave l'a collé, ou il est arrivé seul. L'heure d'un message collé est celle du collage. */
export type SourceDemande = "collee" | "recue";

/** `autreTexte` : le premier envoi de ce collage était arrivé, et la cave a changé sa saisie depuis. Rien n'est ajouté. */
export type Reception = { ignoree: true } | { ignoree: false; id: string; etat: EtatDemande; envoiAuto: boolean; autreTexte?: boolean };

/** Ce que ce collage a déjà inscrit, si son premier envoi était arrivé. */
async function premierCollage(tx: Transaction, e: Entrant, contact: string, texte: string): Promise<Reception | null> {
  if (!e.cle || !estUuid(e.cle)) return null;
  const [d] = await tx.select().from(demandes).where(eq(demandes.id, e.cle));
  if (!d) return null;
  const nom = e.expediteurNom.trim();
  const autreTexte = d.canal !== e.canal || d.expediteurContact !== contact || d.sujet !== e.sujet.trim() || d.texte !== texte || (!!nom && nom !== d.expediteurNom);
  return { ignoree: false, id: d.id, etat: d.etat, envoiAuto: d.valideePar === "automatique", ...(autreTexte && { autreTexte }) };
}

/**
 * E6.2 à E6.4 — Un message arrive. L'IA le lit (hors transaction), EnCave décide et prépare la réponse.
 * Un message sans rapport n'est pas gardé : il est seulement compté (section 12).
 */
export async function recevoirDemande(
  cave: Cave,
  e: Entrant,
  { analyseur, source, maintenant = new Date(), b }: { analyseur: Analyseur; source: SourceDemande; maintenant?: Date; b?: Base },
): Promise<Reception> {
  const texte = e.texte.trim().slice(0, REGLAGES_ASSISTANT.longueurMaxMessage);
  if (!texte) throw new DemandeRefusee("Le message est vide.");
  const contact = e.canal === "email" ? e.expediteurContact.trim().toLowerCase() : e.expediteurContact.trim();
  // Avant l'IA : un collage déjà inscrit ne coûte pas une seconde lecture.
  const deja = e.cle ? await avecCave(cave.id, (tx) => premierCollage(tx, e, contact, texte), b) : null;
  if (deja) return deja;
  const { toutes, decision: ctxDecision, analyse: ctxAnalyse } = await chargerContexte(cave, maintenant, b);

  let analyse: Analyse | null = null;
  let echec: string | null = null;
  if (cave.assistantActif) {
    try {
      analyse = await analyseur({ sujet: e.sujet.trim(), texte, expediteur: e.expediteurNom.trim() }, ctxAnalyse);
    } catch (err) {
      if (!(err instanceof AnalyseImpossible)) throw err;
      echec = "L'assistant n'a pas pu lire ce message : à traiter à la main.";
    }
  }
  const d = analyse ? decider(analyse, ctxDecision) : null;
  const caveDefaut = (cave.langues[0] ?? LANGUE_DE_SAISIE) as Langue;
  const langue = analyse ? langueRetenue(analyse, caveDefaut) : caveDefaut;

  return avecCave(
    cave.id,
    async (tx) => {
      if (d?.etat === "ignorer") {
        await tx
          .insert(demandesIgnorees)
          .values({ caveId: cave.id, semaine: lundiDe(dateLocale(maintenant)), nombre: 1 })
          .onConflictDoUpdate({ target: [demandesIgnorees.caveId, demandesIgnorees.semaine], set: { nombre: sql`${demandesIgnorees.nombre} + 1` } });
        return { ignoree: true as const };
      }
      const [connu] = await tx
        .select({ id: visiteurs.id, nom: visiteurs.nom, langue: visiteurs.langue })
        .from(visiteurs)
        .where(e.canal === "email" ? eq(visiteurs.email, contact) : eq(visiteurs.telephone, contact))
        .limit(1);
      // Règle transverse : la langue du visiteur est mémorisée à sa première réservation.
      const langueVisiteur = connu?.langue ?? langue;
      const nom = analyse?.nom?.trim() || e.expediteurNom.trim() || connu?.nom || "";
      let reponse: { sujet: string; texte: string } | null = null;
      let reponseFr: string | null = null;
      let montantAnnonceCentimes: number | null = null;
      if (d && d.etat === "brouillon" && d.offreId && d.personnes) {
        const o = toutes.find((x) => x.id === d.offreId)!;
        const personnes = d.personnes;
        const composer = (l: Langue) => composerReponse({
          langue: l,
          nom: nom || null,
          offre: { ...o, titre: titreEn(o, l) },
          enLigneDisponible: enLigneDisponible(cave),
          modePaiement: o.modePaiement,
          dateVoulue: analyse!.date!,
          personnes,
          creneaux: d.creneaux,
          alternatives: d.alternatives,
          lien: lienReservation(cave.slug, { langue: langueVisiteur, offreId: o.id, date: d.creneaux[0].date, ...personnes }),
          signature: cave.signature || cave.nom,
        });
        reponse = composer(langueVisiteur);
        montantAnnonceCentimes = montantReservation(o, personnes.adultes, personnes.enfants, []);
        // La cave relit avant d'envoyer : le même message, composé en français, sans appel à l'IA.
        if (langueVisiteur !== LANGUE_DE_SAISIE) reponseFr = composer(LANGUE_DE_SAISIE).texte;
      }
      const auto = d?.etat === "brouillon" && d.envoiAuto;
      const [r] = await tx
        .insert(demandes)
        .values({
          ...(e.cle && estUuid(e.cle) && { id: e.cle }),
          caveId: cave.id,
          canal: e.canal,
          expediteurNom: e.expediteurNom.trim() || nom,
          expediteurContact: contact,
          sujet: e.sujet.trim(),
          texte,
          recueLe: maintenant,
          etat: auto ? "envoyee" : (d?.etat ?? "a_la_main"),
          categorie: analyse?.categorie ?? null,
          langue: langueVisiteur,
          analyse: analyse ?? null,
          raison: d ? d.raison : (echec ?? (cave.assistantActif ? null : "L'assistant est coupé : réponds toi-même.")),
          offreId: d?.offreId ?? null,
          date: analyse?.date ?? null,
          heure: analyse?.heure ?? null,
          adultes: analyse?.adultes ?? null,
          enfants: analyse?.enfants ?? null,
          creneaux: d?.creneaux ?? [],
          montantAnnonceCentimes,
          reponseSujet: reponse?.sujet ?? null,
          reponse: reponse?.texte ?? null,
          reponseFr,
          valideePar: auto ? "automatique" : null,
          reponduLe: auto ? maintenant : null,
          envoi: auto ? "a_envoyer" : null,
          visiteurId: connu?.id ?? null,
          idExterne: e.idExterne ?? null,
          modifieeLe: maintenant,
        })
        .onConflictDoNothing()
        .returning({ id: demandes.id, etat: demandes.etat });
      // Le même message, reçu deux fois au même instant : le second ne compte pas.
      if (!r) return (await premierCollage(tx, e, contact, texte)) ?? { ignoree: true as const };
      await noterDemande(tx, cave.id, r.id, "recue", { canal: e.canal, etat: r.etat, auto, source, brouillon: reponse !== null });
      return { ignoree: false as const, id: r.id, etat: r.etat, envoiAuto: auto };
    },
    b,
  );
}

async function noterDemande(tx: Transaction, caveId: string, id: string, action: string, details: object = {}) {
  await tx.insert(journal).values({ caveId, objet: "demande", objetId: id, action, details });
}

/** Une question posée à l'assistant de la cave (D-152) : on compte, le texte n'est jamais gardé. Un échec ne bloque pas la réponse. */
export async function noterQuestion(caveId: string, voix: boolean, b?: Base): Promise<void> {
  try {
    await avecCave(caveId, (tx) => tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "assistant_question", details: { voix } }), b);
  } catch (e) {
    console.error("Question à l'assistant non comptée.", e instanceof Error ? e.message : e);
  }
}

/* ---------- Lire ---------- */

export type LigneDemande = Pick<Demande, "id" | "canal" | "expediteurNom" | "expediteurContact" | "sujet" | "texte" | "recueLe" | "etat" | "langue" | "raison" | "date" | "reponse" | "reponseFr">;

/**
 * E6.9 — La boîte de réception : à traiter (ou traitées), la plus récente d'abord, et les compteurs.
 * `reservations` : les demandes de réservation en attente, comptées comme « À faire » et le filtre « À traiter ».
 */
export function listerDemandes(
  caveId: string,
  filtre: "traiter" | "traitees",
  maintenant: Date = new Date(),
  b?: Base,
): Promise<{ liste: LigneDemande[]; aTraiter: number; reservations: number; ignoreesSemaine: number }> {
  return avecCave(
    caveId,
    async (tx) => {
      const ouverts = [...ETATS_OUVERTS];
      const liste = await tx
        .select({
          id: demandes.id,
          canal: demandes.canal,
          expediteurNom: demandes.expediteurNom,
          expediteurContact: demandes.expediteurContact,
          sujet: demandes.sujet,
          texte: demandes.texte,
          recueLe: demandes.recueLe,
          etat: demandes.etat,
          langue: demandes.langue,
          raison: demandes.raison,
          date: demandes.date,
          reponse: demandes.reponse,
          reponseFr: demandes.reponseFr,
        })
        .from(demandes)
        .where(filtre === "traiter" ? inArray(demandes.etat, ouverts) : notInArray(demandes.etat, ouverts))
        .orderBy(desc(demandes.recueLe))
        .limit(REGLAGES_ASSISTANT.listeMax);
      const [{ n, enAttente }] = await tx
        .select({ n: sql<number>`count(*)::int`, enAttente: sql<number>`(select count(*)::int from ${reservations} where ${reservations.statut} = 'demandee')` })
        .from(demandes)
        .where(inArray(demandes.etat, [...ETATS_A_TRAITER]));
      const [ign] = await tx.select({ nombre: demandesIgnorees.nombre }).from(demandesIgnorees).where(eq(demandesIgnorees.semaine, lundiDe(dateLocale(maintenant))));
      return { liste, aTraiter: n, reservations: enAttente, ignoreesSemaine: ign?.nombre ?? 0 };
    },
    b,
  );
}

/** Le compteur du menu : les demandes qui attendent la cave. */
export function compterDemandes(caveId: string, b?: Base): Promise<number> {
  return avecCave(
    caveId,
    async (tx) => {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(demandes)
        .where(inArray(demandes.etat, [...ETATS_A_TRAITER]));
      return n;
    },
    b,
  );
}

export type FicheDemande = Demande & {
  offreTitre: string | null;
  reservationNumero: number | null;
  creneauxProposes: CreneauPropose[];
  /** Ce que coûterait la réservation inscrite maintenant, au prix du jour. `null` : sur devis, ou pas d'offre. */
  montantDuJour: number | null;
};

/** Qui vient, tel que « Inscrire » l'enregistre. */
const personnesDe = (d: Pick<Demande, "adultes" | "enfants">) => ({ adultes: d.adultes ?? 1, enfants: d.enfants ?? 0 });

export async function lireDemande(caveId: string, id: string, b?: Base): Promise<FicheDemande | null> {
  if (!estUuid(id)) return null;
  return avecCave(
    caveId,
    async (tx) => {
      const [d] = await tx.select().from(demandes).where(eq(demandes.id, id));
      if (!d) return null;
      const [o] = d.offreId ? await chargerOffres(tx, d.offreId) : [];
      let [r] = d.reservationId ? await tx.select({ id: reservations.id, numero: reservations.numero, statut: reservations.statut }).from(reservations).where(eq(reservations.id, d.reservationId)) : [];
      // Annulée, elle laisse la place à une autre de la même demande (un groupe sur deux heures, D-199).
      if (r && STATUTS_ANNULES.includes(r.statut)) r = (await inscritesActives(tx, d))[0] ?? r;
      return { ...d, reservationId: r?.id ?? d.reservationId, offreTitre: o ? titreEn(o, LANGUE_DE_SAISIE) : null, reservationNumero: r?.numero ?? null, creneauxProposes: d.creneaux as CreneauPropose[], montantDuJour: o ? montantReservation(o, personnesDe(d).adultes, personnesDe(d).enfants, []) : null };
    },
    b,
  );
}

/* ---------- Agir ---------- */

async function demandeDeLaCave(tx: Transaction, id: string): Promise<Demande> {
  if (!estUuid(id)) throw new DemandeRefusee("Cette demande n'existe pas.");
  const [d] = await tx.select().from(demandes).where(eq(demandes.id, id)).for("update");
  if (!d) throw new DemandeRefusee("Cette demande n'existe pas.");
  return d;
}

/** `version` : l'empreinte de la réponse que la cave avait à l'écran. Réécrite entre-temps, rien ne part et rien n'est écrasé. */
function refuserSiChangee(d: Demande, version?: string) {
  if (!["brouillon", "a_la_main", "a_chiffrer"].includes(d.etat)) throw new DemandeRefusee("Cette demande a déjà une réponse.");
  if (version !== undefined && version !== empreinteReponse(d)) throw new DemandeRefusee("Cette réponse a changé entre-temps.");
}

/**
 * La cave écrit sa réponse en français : traduite dans la langue du visiteur (hors transaction),
 * elle revient en brouillon, à relire avant l'envoi. `correction` : elle corrige le brouillon de l'assistant,
 * les créneaux proposés restent attachés et le bilan compte une réponse corrigée, pas écrite à la main.
 */
export async function preparerReponse(caveId: string, id: string, texteFr: string, traducteur: TraducteurReponse, b?: Base, version?: string, correction = false): Promise<void> {
  const propre = texteFr.trim();
  if (!propre) throw new DemandeRefusee("La réponse est vide.");
  const d = await lireDemande(caveId, id, b);
  if (!d) throw new DemandeRefusee("Cette demande n'existe pas.");
  // Avant la traduction : un écran dépassé ne coûte pas un appel à l'IA.
  refuserSiChangee(d, version);
  let traduite = propre;
  if (d.langue !== LANGUE_DE_SAISIE) {
    try {
      traduite = await traducteur(propre, d.langue);
    } catch (e) {
      if (e instanceof TraductionReponseImpossible) throw new DemandeRefusee(`${e.message} Réessaie.`);
      throw e;
    }
  }
  await avecCave(
    caveId,
    async (tx) => {
      const x = await demandeDeLaCave(tx, id);
      refuserSiChangee(x, version);
      await tx
        .update(demandes)
        .set({ reponse: traduite, reponseFr: d.langue === LANGUE_DE_SAISIE ? null : propre, reponseSujet: x.reponseSujet ?? (x.sujet ? `Re: ${x.sujet}` : null), etat: "brouillon", ...(!correction && { creneaux: [], montantAnnonceCentimes: null }), modifieeLe: new Date() })
        .where(eq(demandes.id, id));
      await noterDemande(tx, caveId, id, correction ? "reponse_corrigee" : "reponse_ecrite", { traduite: d.langue !== LANGUE_DE_SAISIE });
    },
    b,
  );
}

/** Un navigateur envoie les retours à la ligne d'un champ en \r\n : sans ça, tout texte de plusieurs lignes semblerait corrigé. */
const texteCompare = (t: string | null) => (t ?? "").replace(/\r\n?/g, "\n").trim();

function indisponibles(d: Demande, ctx: ContexteDecision) {
  return propositionsIndisponibles({ ...d, creneaux: d.creneaux as CreneauPropose[] }, ctx);
}

const aRevoir = {
  etat: "a_la_main", raison: "Un créneau proposé n’est plus disponible. Rien n’est parti. Réécris la réponse.",
  creneaux: [], envoi: null, reponduLe: null, valideePar: null, reponseFr: null,
} as const;

/**
 * E6.5 — La cave valide (et a peut-être corrigé) la réponse. Section 11 : les créneaux proposés sont
 * revérifiés au moment de l'envoi ; une seule proposition périmée invalide le texte entier.
 */
export async function validerReponse(
  cave: Cave,
  id: string,
  texte: string,
  par: string,
  { maintenant = new Date(), b, version }: { maintenant?: Date; b?: Base; version?: string } = {},
): Promise<{ etat: EtatDemande; retires: number }> {
  const propre = texteCompare(texte);
  if (!propre) throw new DemandeRefusee("La réponse est vide.");
  const { decision } = await chargerContexte(cave, maintenant, b);
  return avecCave(
    cave.id,
    async (tx) => {
      const d = await demandeDeLaCave(tx, id);
      refuserSiChangee(d, version);
      if (d.etat === "a_la_main" && d.reponse) throw new DemandeRefusee("Un créneau proposé n’est plus disponible. Réécris la réponse.");
      const proposes = d.creneaux as CreneauPropose[];
      const retires = indisponibles(d, decision);
      if (retires) {
        await tx.update(demandes).set({ ...aRevoir, modifieeLe: maintenant }).where(eq(demandes.id, id));
        await noterDemande(tx, cave.id, id, "creneaux_remplis");
        return { etat: "a_la_main" as const, retires };
      }
      const etat: EtatDemande = proposes.length ? "envoyee" : "repondue";
      const modifiee = propre !== texteCompare(d.reponse);
      const traces = await tx.select({ action: journal.action }).from(journal).where(and(eq(journal.objet, "demande"), eq(journal.objetId, id), inArray(journal.action, ["reponse_ecrite", "reponse_corrigee"])));
      const ecrite = traces.some((t) => t.action === "reponse_ecrite");
      const corrigee = traces.some((t) => t.action === "reponse_corrigee");
      await tx
        .update(demandes)
        .set({ reponse: propre, etat, reponseFr: modifiee ? null : d.reponseFr, valideePar: par, reponduLe: maintenant, envoi: "a_envoyer", erreurEnvoi: null, modifieeLe: maintenant })
        .where(eq(demandes.id, id));
      await noterDemande(tx, cave.id, id, "reponse_validee", { par, creneauxRetires: retires, origine: ecrite || !d.reponse ? "main" : "assistant", modifiee: modifiee || corrigee });
      return { etat, retires };
    },
    b,
  );
}

/** Classer sans répondre (une demande à laquelle la cave a répondu ailleurs, ou un doublon). `version` : comme pour répondre, un écran dépassé ne cache pas la réponse d'un collègue. */
export function classerDemande(caveId: string, id: string, b?: Base, version?: string): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const d = await demandeDeLaCave(tx, id);
      if (!["brouillon", "a_la_main", "a_chiffrer", "envoyee"].includes(d.etat)) throw new DemandeRefusee("Cette demande est déjà traitée.");
      if (version !== undefined && version !== empreinteReponse(d)) throw new DemandeRefusee("Cette demande a changé entre-temps.");
      await tx.update(demandes).set({ etat: "classee", modifieeLe: new Date() }).where(eq(demandes.id, id));
      await noterDemande(tx, caveId, id, "classee", { avant: d.etat });
    },
    b,
  );
}

/** Annuler le classement sans renvoyer de message ni réactiver une proposition périmée. */
export function rouvrirDemande(caveId: string, id: string, b?: Base) {
  return avecCave(caveId, async tx => {
    const d = await demandeDeLaCave(tx, id);
    if (d.etat !== "classee") throw new DemandeRefusee("Cette demande est déjà ouverte.");
    const [trace] = await tx.select({ details: journal.details }).from(journal)
      .where(and(eq(journal.objet, "demande"), eq(journal.objetId, id), eq(journal.action, "classee")))
      .orderBy(desc(journal.le)).limit(1);
    const avant = (trace?.details as { avant?: EtatDemande } | undefined)?.avant;
    // Une réponse retirée de la file pendant le classement a perdu sa date de validation.
    let etat: EtatDemande = "a_la_main";
    if (avant && ETATS_OUVERTS.includes(avant)) {
      if (avant !== "envoyee" || d.reponduLe) etat = avant;
    } else if (d.reponduLe) etat = "envoyee";
    else if (d.categorie === "groupe") etat = "a_chiffrer";
    else if (d.reponse && !d.raison) etat = "brouillon";
    await tx.update(demandes).set({ etat, modifieeLe: new Date() }).where(eq(demandes.id, id));
    await noterDemande(tx, caveId, id, "rouverte", { etat });
  }, b);
}

/**
 * E6.6 — Le visiteur a confirmé un des créneaux proposés : la réservation s'inscrit, places revérifiées (E3).
 * `montantAffiche` : le total que montrait l'écran. Un autre total aujourd'hui, et rien n'est inscrit.
 */
export function inscrireDepuisDemande(cave: Cave, id: string, choix: { date: string; heure: string; montantAffiche?: number | null }, maintenant: Date = new Date(), b?: Base): Promise<{ reservationId: string; nomFiche?: string }> {
  // Une seule transaction, la demande verrouillée : deux touchers sur « Inscrire » ne font jamais deux réservations (audit n° 8).
  return avecCave(
    cave.id,
    async (tx) => {
      const d = await demandeDeLaCave(tx, id);
      // Le second toucher trouve la réservation déjà inscrite : il la montre, sans erreur (campagne de l'audit).
      // Celle qui tient encore, même quand la première a été annulée ou jamais payée.
      const [tenue] = await inscritesActives(tx, d);
      if (tenue) {
        if (d.etat !== "inscrite") await tx.update(demandes).set({ etat: "inscrite", reservationId: tenue.id, modifieeLe: maintenant }).where(eq(demandes.id, id));
        return { reservationId: tenue.id };
      }
      if (d.etat === "inscrite" && d.reservationId) return { reservationId: d.reservationId };
      if (!d.offreId) throw new DemandeRefusee("Cette demande n'a pas d'offre à inscrire.");
      if (d.etat !== "envoyee") throw new DemandeRefusee("Cette demande n'attend pas de confirmation.");
      if (!(d.creneaux as CreneauPropose[]).some((c) => c.date === choix.date && c.heure === choix.heure)) throw new DemandeRefusee("Ce créneau n'a pas été proposé.");
      const s: NouvelleReservation = {
        offreId: d.offreId,
        date: choix.date,
        heure: choix.heure,
        ...personnesDe(d),
        montantAffiche: choix.montantAffiche,
        nom: d.expediteurNom || d.expediteurContact,
        contact: d.expediteurContact,
        langue: d.langue,
        canal: d.canal,
        remarques: ((d.analyse as Analyse | null)?.remarques ?? "").slice(0, 1000),
        options: [],
        forcer: false,
        visiteurId: d.visiteurId ?? undefined,
      };
      const refus = verifierSaisie(s);
      if (refus) throw new SaisieReservationRefusee(refus);
      const { id: reservationId, nomFiche } = await creerDans(tx, cave, s, maintenant);
      const [r] = await tx.select({ visiteurId: reservations.visiteurId }).from(reservations).where(eq(reservations.id, reservationId));
      await tx.update(demandes).set({ etat: "inscrite", reservationId, visiteurId: r.visiteurId, modifieeLe: maintenant }).where(eq(demandes.id, id));
      await noterDemande(tx, cave.id, id, "inscrite", { reservationId });
      // Sans nom dans le message, c'est son adresse qui en tient lieu : rien n'est écarté.
      return { reservationId, nomFiche: d.expediteurNom ? nomFiche : undefined };
    },
    b,
  );
}

/**
 * E6.6 — La cave inscrit elle-même la réservation d'une demande (un groupe, une réponse écrite à la main) : la demande est
 * réglée avec elle, sinon elle resterait « À chiffrer » et un collègue l'inscrirait une seconde fois.
 * `vue` : la réservation déjà inscrite que l'écran vient de montrer ; la cave en veut une deuxième (un groupe sur deux heures, D-199).
 */
export function inscrireSaisie(cave: Cave, id: string, s: NouvelleReservation, maintenant: Date, vue = "", b?: Base): Promise<ReservationCreee> {
  return creerReservation(cave, s, maintenant, b, async (tx) => {
    // Verrouillée avant l'offre et la cave (D-126). Effacée entre-temps, elle n'empêche pas d'inscrire.
    const [d] = estUuid(id) ? await tx.select().from(demandes).where(eq(demandes.id, id)).for("update") : [];
    if (!d) return;
    // Quel que soit l'état : un paiement jamais fait remet la demande à « envoyée », une deuxième réservation peut tenir.
    const actives = await inscritesActives(tx, d);
    if (d.etat === "inscrite" || actives.length) {
      // Le premier envoi de cette même saisie, resté sans réponse : `creerDans` rendra sa réservation.
      if (s.cleSoumission && estUuid(s.cleSoumission) && (await soumissionPrecedente(tx, cave.id, s.cleSoumission))) return;
      const [r] = actives;
      if (r && !actives.some((a) => a.id === vue)) throw new DemandeDejaInscrite(MESSAGES_RESERVATION.dejaInscrite.replace("{visite}", () => `${r.nom}, ${premierDuMois(libelleJour(r.date))}, ${r.heure}`), r.id);
    }
    return async (reservationId) => {
      // Une deuxième, voulue : notée avec la demande, qui garde la première tant qu'elle tient.
      if (actives.length && d.etat === "inscrite") return noterDemande(tx, cave.id, id, "inscrite", { reservationId, avant: d.etat });
      const [r] = await tx.select({ visiteurId: reservations.visiteurId }).from(reservations).where(eq(reservations.id, reservationId));
      await tx.update(demandes).set({ etat: "inscrite", reservationId, visiteurId: r.visiteurId, modifieeLe: maintenant }).where(eq(demandes.id, id));
      await noterDemande(tx, cave.id, id, "inscrite", { reservationId, avant: d.etat });
    };
  });
}

/** Les réservations de cette demande qui tiennent encore, la première inscrite d'abord : celle qu'elle montre, et celles notées ensuite. */
async function inscritesActives(tx: Transaction, d: Demande) {
  const notees = await tx
    .select({ id: sql<string | null>`${journal.details}->>'reservationId'` })
    .from(journal)
    .where(and(eq(journal.objet, "demande"), eq(journal.objetId, d.id), eq(journal.action, "inscrite")));
  const ids = [d.reservationId, ...notees.map((n) => n.id)].filter((x): x is string => !!x);
  if (!ids.length) return [];
  return tx
    .select({ id: reservations.id, numero: reservations.numero, statut: reservations.statut, date: reservations.date, heure: reservations.heure, nom: visiteurs.nom })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(and(inArray(reservations.id, ids), notInArray(reservations.statut, [...STATUTS_ANNULES])))
    .orderBy(reservations.numero);
}

/** Comme inscrireDepuisDemande, verrouiller la demande avant l’offre et la cave (D-126). */
export async function demandeEnLigneVerrouillee(tx: Transaction, email: string | null, offreId: string) {
  if (!email || !estUuid(offreId)) return;
  const [d] = await tx
    .select({ id: demandes.id })
    .from(demandes)
    .where(and(eq(demandes.expediteurContact, email.toLowerCase()), eq(demandes.etat, "envoyee"), eq(demandes.offreId, offreId)))
    .orderBy(desc(demandes.recueLe))
    .limit(1)
    .for("update");
  return d?.id;
}

export async function lierDemandeEnLigne(tx: Transaction, caveId: string, demandeId: string, reservationId: string): Promise<void> {
  await tx.update(demandes).set({ etat: "inscrite", reservationId, modifieeLe: new Date() }).where(eq(demandes.id, demandeId));
  await tx.insert(journal).values({ caveId, objet: "demande", objetId: demandeId, action: "inscrite", details: { reservationId, par: "visiteur" } });
}

/* ---------- Réglages (section 11) ---------- */

export function reglerAssistant(caveId: string, r: { actif: boolean; automatique: boolean }, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ assistantActif: r.actif, assistantAutomatique: r.actif && r.automatique }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "assistant_regle", details: r });
    },
    b,
  );
}

/* ---------- Envoyer la réponse (garde-fou D-064) ---------- */

/**
 * Envoie les réponses validées. E-mail : par Brevo, au nom de la cave, derrière le garde-fou.
 * WhatsApp (D-113) : du numéro de la cave relié, derrière le même garde-fou, dans les 24 heures qui suivent
 * le message du visiteur ; sinon (pas relié, fenêtre fermée) la réponse reste à copier.
 */
export async function expedierReponses(
  caveId: string,
  {
    config: reglage,
    configWa: reglageWa = configWhatsApp(process.env),
    envoyer,
    envoyerWa = envoyerTexte,
    maintenant = new Date(),
    b,
    bilan,
  }: { bilan?: Bilan; config?: ConfigEnvoi; configWa?: ConfigWhatsApp; envoyer?: typeof envoyerEmail; envoyerWa?: typeof envoyerTexte; maintenant?: Date; b?: Base } = {},
): Promise<number> {
  const { cave, aEnvoyer, jetonWa } = await avecCave(
    caveId,
    async (tx) => {
      const cave = bilan
        ? await caveAvecBilan(tx, caveId, bilan, maintenant)
        : (await tx.select().from(caves).where(eq(caves.id, caveId)))[0];
      // D-125 : laisser les deux canaux dans la file pour la prochaine reprise.
      if (cave.validation !== "validee") return { cave, aEnvoyer: [], jetonWa: null };
      // Un envoi coupé en route (« en cours » depuis trop longtemps) est repris, sans risque de doublon rapide.
      const coupe = new Date(Date.now() - REGLAGES_ASSISTANT.repriseApresMinutes * 60_000);
      // Prendre et marquer en une seule requête : deux appels au même instant ne prennent jamais la même réponse (audit n° 7).
      const aEnvoyer = await tx
        .update(demandes)
        .set({ envoi: "en_cours", modifieeLe: new Date() })
        .where(or(eq(demandes.envoi, "a_envoyer"), and(eq(demandes.envoi, "en_cours"), lt(demandes.modifieeLe, coupe))))
        .returning();
      aEnvoyer.sort((x, y) => (x.reponduLe?.getTime() ?? 0) - (y.reponduLe?.getTime() ?? 0));
      const jetonWa = cave.whatsappNumeroId && aEnvoyer.some((d) => d.canal === "whatsapp") ? await jetonWhatsApp(tx, reglageWa.cle) : null;
      return { cave, aEnvoyer, jetonWa };
    },
    b,
  );
  const config = configPourCave(reglage ?? configEnvoi(process.env), cave.demonstration);
  const configWa = configWhatsAppPourCave(reglageWa, cave.demonstration);
  // Une reprise, notamment après validation de la cave, peut arriver plusieurs jours plus tard.
  const contexte = aEnvoyer.some(d => (d.creneaux as CreneauPropose[]).length)
    ? await chargerContexte(cave, maintenant, b) : null;
  let partis = 0;
  for (const d of aEnvoyer) {
    if (contexte && indisponibles(d, contexte.decision)) {
      await avecCave(caveId, async tx => {
        const actuelle = await demandeDeLaCave(tx, d.id);
        if (actuelle.envoi !== "en_cours") return;
        const retrait = actuelle.etat === "inscrite"
          ? { envoi: null }
          : { ...aRevoir, etat: actuelle.etat === "classee" ? "classee" as const : aRevoir.etat };
        await tx.update(demandes).set({ ...retrait, modifieeLe: maintenant }).where(eq(demandes.id, d.id));
        await noterDemande(tx, caveId, d.id, "creneaux_remplis");
      }, b);
      continue;
    }
    let etat: Demande["envoi"] = "envoye";
    let erreur: string | null = null;
    if (d.canal === "whatsapp") {
      [etat, erreur] = await repondreSurWhatsApp(d, { numeroId: cave.whatsappNumeroId, jeton: jetonWa }, { configWa, envoyerWa, maintenant });
      if (etat === "envoye") partis++;
      if (bilan && (etat === "echec" || etat === "bloque")) bilan.echec++;
      await avecCave(caveId, (tx) => tx.update(demandes).set({ envoi: etat, erreurEnvoi: erreur }).where(eq(demandes.id, d.id)), b);
      continue;
    }
    const decision = decisionEnvoi(config, d.expediteurContact);
    if (decision !== "envoyer") [etat, erreur] = [ETAT_DE[decision], ERREUR_DE[decision] ?? null];
    else {
      try {
        // 8.5 — Mis en page avec le nom et les coordonnées de la cave, dans la langue du visiteur.
        const courriel = rendreCourrielReponse({ langue: d.langue, cave, sujet: d.reponseSujet ?? (d.sujet ? `Re: ${d.sujet}` : cave.nom), texte: d.reponse ?? "" });
        await (envoyer ?? envoyerEmail)(
          redirigerEnTest(config, {
            de: { nom: cave.nom, email: config.expediteur ?? "" },
            a: { nom: d.expediteurNom, email: d.expediteurContact },
            repondreA: cave.email ? { nom: cave.nom, email: cave.email } : null,
            sujet: courriel.sujet,
            texte: courriel.texte,
            html: courriel.html,
          }),
          { cle: config.cle! },
        );
        partis++;
      } catch (e) {
        [etat, erreur] = ["echec", e instanceof Error ? e.message : "Échec de l'envoi."];
      }
    }
    if (bilan && (etat === "echec" || etat === "bloque")) bilan.echec++;
    await avecCave(caveId, (tx) => tx.update(demandes).set({ envoi: etat, erreurEnvoi: erreur }).where(eq(demandes.id, d.id)), b);
  }
  return partis;
}

/** E6.1 — Une réponse WhatsApp : du numéro de la cave, ou à copier quand elle ne peut pas partir. */
async function repondreSurWhatsApp(
  d: Demande,
  relie: { numeroId: string | null; jeton: string | null },
  { configWa, envoyerWa, maintenant }: { configWa: ConfigWhatsApp; envoyerWa: typeof envoyerTexte; maintenant: Date },
): Promise<[NonNullable<Demande["envoi"]>, string | null]> {
  if (!relie.numeroId || !relie.jeton) return ["bloque", "WhatsApp n'est pas relié : copie la réponse dans WhatsApp."];
  const decision = decisionWhatsApp(configWa, d.expediteurContact, d.recueLe, maintenant);
  if (decision === "simuler") return ["simule", RAISON_WHATSAPP.simuler];
  if (decision !== "envoyer") return ["bloque", RAISON_WHATSAPP[decision]];
  try {
    await envoyerWa({ numeroId: relie.numeroId, jeton: relie.jeton, a: d.expediteurContact, texte: d.reponse ?? "" }, { version: configWa.versionApi });
    return ["envoye", null];
  } catch (e) {
    return ["echec", e instanceof Error ? e.message : "Échec de l'envoi."];
  }
}

/** La tâche du soir reprend les réponses validées restées sans envoi (envoi interrompu). */
export function reprendreReponses(b?: Base) {
  return pourChaqueCave((cave, bilan) => expedierReponses(cave.id, { b, bilan }), b);
}

/* ---------- L'assistant du vigneron (E6.7, E6.8) ---------- */

export type CreneauLibre = { offreId: string; offre: string; date: DateLocale; heure: string; restantes: number; capacite: number; etat: EtatCreneau };

/** « Combien de places samedi ? » : chaque créneau de la période, avec les places libres (E2, E3.2), et les jours fermés. */
export async function placesEntre(cave: Cave, du: DateLocale, au: DateLocale, maintenant: Date = new Date(), b?: Base): Promise<{ fermes: { date: DateLocale; motif: string }[]; creneaux: CreneauLibre[] }> {
  const { toutes, decision, fermetures } = await chargerContexte(cave, maintenant, b);
  const ouvertes = toutes.filter(reservable);
  const fermes: { date: DateLocale; motif: string }[] = [];
  const creneaux: CreneauLibre[] = [];
  for (let date = du; date <= au; date = ajouterJours(date, 1)) {
    const fermeture = fermetureDu(date, fermetures);
    if (fermeture) fermes.push({ date, motif: fermeture.motif });
    const duJour = ouvertes.flatMap((o) =>
      decision
        .creneauxDu(o.id, date)
        .filter((c) => !c.horsGrille && c.etat !== "passe")
        .map((c) => ({ offreId: o.id, offre: titreEn(o, LANGUE_DE_SAISIE), date, heure: c.heure, restantes: c.restantes, capacite: c.capacite, etat: c.etat })),
    );
    creneaux.push(...duJour.sort((x, y) => x.heure.localeCompare(y.heure)));
  }
  return { fermes, creneaux };
}

/** Les offres réservables, pour l'IA (« groupe Müller samedi 15h » → laquelle ?). */
export async function offresPourAssistant(caveId: string, b?: Base): Promise<{ id: string; titre: string }[]> {
  const liste = await avecCave(caveId, (tx) => chargerOffres(tx), b);
  return liste.filter(reservable).map((o) => ({ id: o.id, titre: titreEn(o, LANGUE_DE_SAISIE) }));
}

