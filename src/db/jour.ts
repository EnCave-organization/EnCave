/**
 * E7 — Le jour J : la liste du jour (E7.1), la note après la visite (E7.3), les visiteurs sans réservation (E7.6).
 * Lecture : une transaction, une requête par table (D-057). L'arrivée et l'absence passent par `marquerPresence` (E3).
 */
import { createHash } from "node:crypto";
import { and, asc, eq, gt, inArray, or, sql } from "drizzle-orm";
import { avecCave, estUuid, type Base } from "./client";
import { chargerOffres, type Cave, type OffreEnBase } from "./offres";
import { lireDisponibilites, quiCompte, type CalendrierEnBase } from "./calendrier";
import { messageUtile } from "./notifications";
import { noter, offreVerrouillee, PremierEnvoiArrive, SaisieReservationRefusee, soumissionPrecedente } from "./reservations";
import { demandes, messagesVisiteur, paiements, reservations, visiteurs } from "./schema";
import { payeNet, remboursePar } from "@/domaine/paiement/regles";
import { heureParlee } from "@/domaine/calendrier/format";
import { estDateLocale, estHeureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { ETATS_A_TRAITER } from "@/domaine/demandes/choix";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { MESSAGES_RESERVATION, montantReservation, type Canal, type EtatDevis, type StatutReservation, type TypeMessage } from "@/domaine/reservations/regles";
import type { OptionReservee } from "@/domaine/reservations/regles";
import { ERREUR_PREVENU } from "@/domaine/notifications/choix";
import { MESSAGES_JOUR, REGLES_SUIVI } from "@/domaine/jour/regles";

export type InviteDuJour = {
  modifieeLe: Date;
  id: string;
  offreId: string;
  heure: string;
  nom: string;
  langue: Langue;
  adultes: number;
  enfants: number;
  remarques: string;
  noteApres: string;
  statut: StatutReservation;
  canal: Canal;
  vueLe: Date | null;
  devis: EtatDevis | null;
  options: OptionReservee[];
  montantCentimes: number | null;
  /** E8 — Payé en ligne, remboursements déduits. */
  paye: number;
  rembourse: number;
};

export type ATraiter = { modifieeLe: Date; id: string; nom: string; personnes: number; date: string; heure: string; statut: StatutReservation; canal: Canal; vueLe: Date | null; devis: EtatDevis | null; tenueJusquAu: Date | null };

/** Un message que le visiteur n'a pas reçu, pour une visite à venir. */
export type NonParti = { id: string; reservationId: string; type: TypeMessage; nom: string; date: string; heure: string };

export type Journee = {
  offres: OffreEnBase[];
  dispo: CalendrierEnBase;
  invites: InviteDuJour[];
  /** Les réservations qui attendent la cave (à valider, à chiffrer), tous jours confondus. */
  aTraiter: ATraiter[];
  nonPartis: NonParti[];
  /** Les messages reçus par l'assistant et pas encore traités (E6). */
  demandes: number;
  prochaine?: Pick<ATraiter, "id" | "date" | "heure" | "nom" | "personnes">;
};

/** E7.1 — Tout ce que la page « Aujourd'hui » montre, en une transaction. */
export function lireJournee(caveId: string, date: string, b?: Base, maintenant = new Date()): Promise<Journee> {
  return avecCave(
    caveId,
    async (tx) => {
      const offresCave = await chargerOffres(tx);
      const dispo = await lireDisponibilites(tx);
      const invites = await tx
        .select({
          id: reservations.id,
          modifieeLe: reservations.modifieeLe,
          offreId: reservations.offreId,
          heure: reservations.heure,
          nom: visiteurs.nom,
          langue: reservations.langue,
          adultes: reservations.adultes,
          enfants: reservations.enfants,
          remarques: reservations.remarques,
          noteApres: reservations.noteApres,
          statut: reservations.statut,
          canal: reservations.canal,
          vueLe: reservations.vueLe,
          devis: reservations.devis,
          options: reservations.options,
          montantCentimes: reservations.montantCentimes,
        })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        // Un paiement en ligne jamais fini n'est plus une visite attendue, comme dans l'agenda.
        .where(and(eq(reservations.date, date), quiCompte))
        .orderBy(asc(reservations.heure), asc(reservations.creeeLe));
      const [prochaine] = invites.length ? [] : await tx
        .select({
          id: reservations.id, date: reservations.date, heure: reservations.heure, nom: visiteurs.nom,
          personnes: sql<number>`(${reservations.adultes} + ${reservations.enfants})::int`,
        })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(and(gt(reservations.date, date), eq(reservations.statut, "confirmee")))
        .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.creeeLe))
        .limit(1);
      const ids = invites.map((i) => i.id);
      const mouvements = ids.length ? await tx.select().from(paiements).where(inArray(paiements.reservationId, ids)) : [];
      const avecPaye = invites.map((i) => {
        const ms = mouvements.filter((m) => m.reservationId === i.id);
        return { ...i, paye: payeNet(ms), rembourse: remboursePar(ms) };
      });
      const aTraiter = await tx
        .select({
          id: reservations.id,
          modifieeLe: reservations.modifieeLe,
          nom: visiteurs.nom,
          personnes: sql<number>`(${reservations.adultes} + ${reservations.enfants})::int`,
          date: reservations.date,
          heure: reservations.heure,
          statut: reservations.statut,
          canal: reservations.canal,
          vueLe: reservations.vueLe,
          devis: reservations.devis,
          tenueJusquAu: reservations.tenueJusquAu,
        })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(eq(reservations.statut, "demandee"))
        .orderBy(asc(reservations.date), asc(reservations.heure))
        .limit(REGLES_SUIVI.aFaireMax);
      const nonPartis = await tx
        .select({ id: messagesVisiteur.id, reservationId: reservations.id, type: messagesVisiteur.type, nom: visiteurs.nom, date: reservations.date, heure: reservations.heure })
        .from(messagesVisiteur)
        .innerJoin(reservations, eq(reservations.id, messagesVisiteur.reservationId))
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(and(eq(messagesVisiteur.etat, "echec"), messageUtile(tx, maintenant)))
        .orderBy(asc(reservations.date), asc(reservations.heure), asc(messagesVisiteur.creeLe))
        .limit(REGLES_SUIVI.aFaireMax);
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(demandes).where(inArray(demandes.etat, [...ETATS_A_TRAITER]));
      return { offres: offresCave, dispo, invites: avecPaye as InviteDuJour[], aTraiter, nonPartis, prochaine, demandes: n };
    },
    b,
  );
}

/** « C'est réglé » : la cave a prévenu le visiteur elle-même. Le message non parti n'est plus jamais repris. */
export function reglerMessage(caveId: string, id: string, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const enEchec = eq(messagesVisiteur.etat, "echec");
      const dejaRegle = eq(messagesVisiteur.erreur, ERREUR_PREVENU);
      const [m] = estUuid(id)
        ? await tx.update(messagesVisiteur).set({ etat: "bloque", erreur: ERREUR_PREVENU }).where(and(eq(messagesVisiteur.id, id), or(enEchec, dejaRegle))).returning({ reservationId: messagesVisiteur.reservationId })
        : [];
      if (!m) throw new SaisieReservationRefusee(MESSAGES_JOUR.messageRegle);
      await noter(tx, caveId, "reservation", m.reservationId, "message_regle", { messageId: id });
    },
    b,
  );
}

/** E7.3 — Ce qu'ils ont aimé, ce qu'ils ont acheté. Seulement après la visite (venus ou absents). Jamais envoyé. */
export function noterApresVisite(caveId: string, id: string, note: string, b?: Base): Promise<void> {
  const t = note.trim();
  if (t.length > REGLES_SUIVI.noteMax) return Promise.reject(new SaisieReservationRefusee(MESSAGES_JOUR.noteLongue));
  return avecCave(
    caveId,
    async (tx) => {
      const [r] = await tx.select({ statut: reservations.statut }).from(reservations).where(eq(reservations.id, id));
      if (!r) throw new SaisieReservationRefusee(MESSAGES_RESERVATION.introuvable);
      if (r.statut !== "venue" && r.statut !== "absente") throw new SaisieReservationRefusee(MESSAGES_JOUR.noteAvant);
      await tx.update(reservations).set({ noteApres: t, modifieeLe: new Date() }).where(eq(reservations.id, id));
      await noter(tx, caveId, "reservation", id, "note_apres");
    },
    b,
  );
}

export type SansReservation = { offreId: string; date: string; heure: string; personnes: number; nom: string; langue: string; cleSoumission?: string };

/**
 * E7.6 — Des visiteurs arrivés sans réserver : ils sont déjà là, donc « venus » d'emblée, et comptés sur le créneau.
 * Aucun contrôle de places ni d'heure passée : c'est la cave qui accueille. Aucun message : on n'a pas leur contact.
 * Renvoyé avec la même clé après une coupure, le même groupe n'est compté qu'une fois ; un autre groupe est refusé une fois, pour que la cave le voie.
 */
export function ajouterSansReservation(cave: Cave, s: SansReservation, b?: Base): Promise<{ id: string }> {
  const { sansReservationMin: min, sansReservationMax: max } = REGLES_SUIVI;
  if (!Number.isInteger(s.personnes) || s.personnes < min || s.personnes > max) return Promise.reject(new SaisieReservationRefusee(MESSAGES_JOUR.personnes));
  if (!(LANGUES as readonly string[]).includes(s.langue)) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.langue));
  if (!estDateLocale(s.date) || !estHeureLocale(s.heure) || !instantDepuis(s.date, s.heure)) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.date));
  const nom = s.nom.trim().slice(0, REGLES_SUIVI.nomMax) || REGLES_SUIVI.nomSansReservation;
  if (s.cleSoumission !== undefined && !estUuid(s.cleSoumission)) return Promise.reject(new SaisieReservationRefusee(MESSAGES_RESERVATION.action));
  const langue = s.langue as Langue;
  const empreinte = s.cleSoumission && createHash("sha256").update(JSON.stringify(["passage", s.cleSoumission.toLowerCase(), s.offreId, s.date, s.heure, s.personnes, nom, langue])).digest("hex");
  return avecCave(
    cave.id,
    async (tx) => {
      const deja = s.cleSoumission && (await soumissionPrecedente(tx, cave.id, s.cleSoumission));
      if (deja) {
        const [r] = await tx
          .select({ empreinte: reservations.empreinteSoumission, heure: reservations.heure, adultes: reservations.adultes, enfants: reservations.enfants, nom: visiteurs.nom })
          .from(reservations)
          .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
          .where(eq(reservations.id, deja.id));
        // Un collègue a pu corriger le groupe depuis : on compare à ce qui avait été envoyé, pas à ce qu'il est devenu.
        if (r.empreinte === empreinte) return { id: deja.id };
        const n = r.adultes + r.enfants;
        throw new PremierEnvoiArrive(MESSAGES_JOUR.premierEnvoi.replace("{groupe}", () => `${r.nom}, ${n} ${n > 1 ? "personnes" : "personne"}, ${heureParlee(r.heure)}`), deja.id);
      }
      const o = await offreVerrouillee(tx, s.offreId);
      const [v] = await tx.insert(visiteurs).values({ caveId: cave.id, nom, langue }).returning({ id: visiteurs.id });
      await noter(tx, cave.id, "visiteur", v.id, "cree");
      const [r] = await tx
        .insert(reservations)
        .values({
          caveId: cave.id,
          offreId: o.id,
          annulationGratuiteHeures: o.annulationGratuiteHeures,
          cleSoumission: s.cleSoumission,
          empreinteSoumission: empreinte,
          visiteurId: v.id,
          date: s.date,
          heure: s.heure,
          adultes: s.personnes,
          enfants: 0,
          langue,
          canal: "sur_place",
          statut: "venue",
          montantCentimes: montantReservation(o, s.personnes, 0, []),
        })
        .returning({ id: reservations.id });
      await noter(tx, cave.id, "reservation", r.id, "sans_reservation", { canal: "sur_place" });
      return { id: r.id };
    },
    b,
  );
}
