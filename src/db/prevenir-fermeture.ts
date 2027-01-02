/**
 * E2.4 — Prévenir les visiteurs d'une fermeture : qui est touché, qui est prévenu, par e-mail ou par téléphone.
 * La ligne unique de `fermetures_prevenus` (une par fermeture et par réservation) empêche un double envoi :
 * aucune réservation n'est verrouillée, pour ne jamais attendre une saisie en cours (D-126).
 */
import { and, asc, between, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import { avecCave, estUuid, type Base, type Transaction } from "./client";
import { donneesMessages, messageUtile, visiteAVenir } from "./notifications";
import type { Cave } from "./offres";
import { fermetures, fermeturesPrevenus, journal, messagesVisiteur, paiements, reservations, visiteurs } from "./schema";
import type { MoyenPrevenir } from "@/domaine/calendrier/choix";
import { aAppeler, etatPrevenu, type EtatPrevenu, type NotePrevenu } from "@/domaine/calendrier/prevenir";
import { ERREUR_PREVENU, type DonneesMessage } from "@/domaine/notifications/regles";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { payeNet } from "@/domaine/paiement/regles";
import type { StatutReservation } from "@/domaine/reservations/choix";
import { adresseApp } from "@/lib/url-site";

/** Une réservation prise un jour que la cave a fermé, une fois par fermeture qui la touche. */
export type Touchee = {
  id: string;
  fermetureId: string;
  date: string;
  heure: string;
  nom: string;
  personnes: number;
  statut: StatutReservation;
  email: string | null;
  telephone: string | null;
  langue: Langue;
  /** E8 — Payé en ligne, remboursements déduits. */
  paye: number;
  note: NotePrevenu | null;
};

/** Les réservations qui tombent dans une fermeture, dans l'ordre des visites. `quelles` : lesquelles comptent encore. */
export async function lireTouchees(tx: Transaction, quelles: SQL | undefined): Promise<Touchee[]> {
  const lignes = await tx
    .select({
      id: reservations.id,
      fermetureId: fermetures.id,
      date: reservations.date,
      heure: reservations.heure,
      nom: visiteurs.nom,
      personnes: sql<number>`(${reservations.adultes} + ${reservations.enfants})::int`,
      statut: reservations.statut,
      email: visiteurs.email,
      telephone: visiteurs.telephone,
      langue: reservations.langue,
      note: { date: fermeturesPrevenus.date, moyen: fermeturesPrevenus.moyen, le: fermeturesPrevenus.le },
      message: { etat: messagesVisiteur.etat, erreur: messagesVisiteur.erreur, envoyeLe: messagesVisiteur.envoyeLe },
    })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .innerJoin(fermetures, between(reservations.date, fermetures.du, fermetures.au))
    .leftJoin(fermeturesPrevenus, and(eq(fermeturesPrevenus.fermetureId, fermetures.id), eq(fermeturesPrevenus.reservationId, reservations.id)))
    .leftJoin(messagesVisiteur, eq(messagesVisiteur.id, fermeturesPrevenus.messageId))
    .where(quelles)
    .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.creeeLe));
  const mouvements = lignes.length ? await tx.select().from(paiements).where(inArray(paiements.reservationId, lignes.map((l) => l.id))) : [];
  return lignes.map(({ note, message, ...l }) => ({
    ...l,
    paye: payeNet(mouvements.filter((p) => p.reservationId === l.id)),
    note: note && { ...note, le: message?.envoyeLe ?? note.le, etat: message?.etat ?? null, erreur: message?.erreur ?? null },
  }));
}

/** Une visite confirmée et à venir : une demande ou un paiement en cours ne reçoit jamais « nous sommes fermés ». */
const confirmeeAVenir = (maintenant: Date) => and(eq(reservations.statut, "confirmee"), visiteAVenir(maintenant));

export type VisiteurAPrevenir = Pick<Touchee, "id" | "date" | "heure" | "nom" | "personnes" | "telephone" | "langue" | "paye"> & {
  etat: EtatPrevenu;
  /** Le message à relire : en français pour la cave, et dans la langue du visiteur. Vide s'il est à appeler. */
  messages: Partial<Record<Langue, DonneesMessage>>;
};

/** L'écran « Prévenir » : ceux qui restent à prévenir ou à appeler, et ce qu'ils recevront. `null` : pas une fermeture de cette cave. */
export function lirePrevenir(cave: Cave, fermetureId: string, emailPossible: (email: string | null) => boolean, maintenant: Date, b?: Base) {
  if (!estUuid(fermetureId)) return Promise.resolve(null);
  return avecCave(
    cave.id,
    async (tx) => {
      const [fermeture] = await tx.select({ id: fermetures.id, du: fermetures.du, au: fermetures.au, motif: fermetures.motif }).from(fermetures).where(eq(fermetures.id, fermetureId));
      if (!fermeture) return null;
      const touchees = (await lireTouchees(tx, and(eq(fermetures.id, fermetureId), confirmeeAVenir(maintenant))))
        .map((t) => ({ ...t, etat: etatPrevenu(t, t.note, emailPossible(t.email)) }))
        .filter((t) => t.etat === "a_prevenir" || aAppeler(t.etat));
      const voulus = touchees
        .filter((t) => t.etat === "a_prevenir")
        .flatMap((t) => [...new Set([LANGUE_DE_SAISIE, t.langue])].map((langue) => ({ reservationId: t.id, type: "fermeture" as const, langue, details: { date: t.date, heure: t.heure } })));
      const lus = await donneesMessages(tx, cave, voulus, adresseApp(), maintenant);
      return {
        fermeture,
        visiteurs: touchees.map(({ id, date, heure, nom, personnes, telephone, langue, paye, etat }): VisiteurAPrevenir => ({
          id, date, heure, nom, personnes, telephone, langue, paye, etat,
          messages: Object.fromEntries(voulus.flatMap((v, i) => (v.reservationId === id ? [[v.langue, lus[i].donnees]] : []))),
        })),
      };
    },
    b,
  );
}

/**
 * Note que ces visiteurs sont prévenus, et rend ceux qui ne l'étaient pas encore pour cette date.
 * Deux appels en même temps : le second attend la ligne du premier, puis n'a plus rien à noter.
 */
async function noterPrevenus(tx: Transaction, caveId: string, fermetureId: string, ids: string[], moyen: MoyenPrevenir, maintenant: Date, emailPossible: (email: string | null) => boolean = () => true) {
  const valables = ids.filter(estUuid);
  if (!estUuid(fermetureId) || !valables.length) return { cibles: [], nouveaux: [] };
  // La fermeture ne peut pas être retirée pendant qu'on prévient.
  const [f] = await tx.select().from(fermetures).where(eq(fermetures.id, fermetureId)).for("key share");
  if (!f) return { cibles: [], nouveaux: [] };
  const cibles = (
    await tx
      .select({ id: reservations.id, date: reservations.date, heure: reservations.heure, langue: reservations.langue, email: visiteurs.email })
      .from(reservations)
      .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
      .where(and(inArray(reservations.id, valables), between(reservations.date, f.du, f.au), confirmeeAVenir(maintenant)))
      // Toujours dans le même ordre : deux appels ne s'attendent jamais l'un l'autre.
      .orderBy(asc(reservations.id))
  ).filter((r) => emailPossible(r.email));
  if (!cibles.length) return { cibles, nouveaux: [] };
  const notes = await tx
    .insert(fermeturesPrevenus)
    .values(cibles.map((r) => ({ caveId, fermetureId, reservationId: r.id, date: r.date, moyen, le: maintenant })))
    .onConflictDoUpdate({
      target: [fermeturesPrevenus.fermetureId, fermeturesPrevenus.reservationId],
      set: { date: sql`excluded.date`, moyen: sql`excluded.moyen`, messageId: null, le: sql`excluded.le` },
      // Un appel remplace un e-mail pas parti : l'adresse a pu être effacée depuis. Détaché de la note, cet e-mail ne repart plus.
      setWhere: sql`${fermeturesPrevenus.date} <> excluded.date or (excluded.moyen = 'telephone' and exists (select 1 from messages_visiteur m
        where m.id = ${fermeturesPrevenus.messageId} and m.etat not in ('a_envoyer', 'en_cours', 'envoye') and m.erreur is distinct from ${ERREUR_PREVENU}))`,
    })
    .returning({ id: fermeturesPrevenus.reservationId });
  const nouveaux = cibles.filter((r) => notes.some((x) => x.id === r.id));
  if (nouveaux.length) {
    await tx.insert(journal).values(nouveaux.map((r) => ({ caveId, objet: "reservation", objetId: r.id, action: "fermeture_prevenue", details: { moyen } })));
  }
  return { cibles, nouveaux };
}

/**
 * Prépare un message pour chaque visiteur coché ; `envoyerPourCave` les envoie. Un identifiant qui ne peut pas le recevoir
 * (demande, annulée entre-temps, autre cave) est ignoré. `deja` : ceux qu'un premier toucher
 * a déjà servis, avec le même mot. `inchanges` : ceux qu'un autre écran a prévenus autrement, ou dont l'e-mail n'est pas parti.
 */
export function prevenirVisiteurs(caveId: string, fermetureId: string, ids: string[], mot: string, emailPossible: (email: string | null) => boolean, maintenant: Date, b?: Base): Promise<{ nouveaux: number; deja: number; inchanges: number }> {
  return avecCave(
    caveId,
    async (tx) => {
      const { cibles, nouveaux } = await noterPrevenus(tx, caveId, fermetureId, ids, "email", maintenant, emailPossible);
      const propre = mot.trim().replace(/\r\n?/g, "\n");
      const anciens = cibles.filter((r) => !nouveaux.includes(r)).map((r) => r.id);
      const deja = anciens.length
        ? await tx
            .select({ id: messagesVisiteur.id })
            .from(fermeturesPrevenus)
            .innerJoin(messagesVisiteur, eq(messagesVisiteur.id, fermeturesPrevenus.messageId))
            .where(and(eq(fermeturesPrevenus.fermetureId, fermetureId), inArray(fermeturesPrevenus.reservationId, anciens), inArray(messagesVisiteur.etat, ["a_envoyer", "en_cours", "envoye"]), sql`coalesce(${messagesVisiteur.details}->>'mot', '') = ${propre}`))
        : [];
      if (nouveaux.length) {
        const messages = await tx
          .insert(messagesVisiteur)
          .values(nouveaux.map((r) => ({ caveId, reservationId: r.id, type: "fermeture" as const, langue: r.langue, details: { date: r.date, heure: r.heure, mot: propre } })))
          .returning({ id: messagesVisiteur.id });
        await tx
          .update(fermeturesPrevenus)
          .set({ messageId: messagesVisiteur.id })
          .from(messagesVisiteur)
          .where(and(eq(fermeturesPrevenus.fermetureId, fermetureId), eq(fermeturesPrevenus.reservationId, messagesVisiteur.reservationId), inArray(messagesVisiteur.id, messages.map((m) => m.id))));
      }
      return { nouveaux: nouveaux.length, deja: deja.length, inchanges: anciens.length - deja.length };
    },
    b,
  );
}

/** « J'ai appelé ». Faux : la réservation n'est plus à prévenir pour cette fermeture, ou un e-mail est parti ou en route. */
export function noterAppel(caveId: string, fermetureId: string, reservationId: string, maintenant: Date, b?: Base): Promise<boolean> {
  return avecCave(
    caveId,
    async (tx) => {
      const { cibles, nouveaux } = await noterPrevenus(tx, caveId, fermetureId, [reservationId], "telephone", maintenant);
      if (nouveaux.length || !cibles.length) return nouveaux.length > 0;
      const [note] = await tx.select({ moyen: fermeturesPrevenus.moyen }).from(fermeturesPrevenus).where(and(eq(fermeturesPrevenus.fermetureId, fermetureId), eq(fermeturesPrevenus.reservationId, reservationId)));
      return note?.moyen === "telephone";
    },
    b,
  );
}

/** « Annuler », juste après « J'ai appelé ». */
export function annulerAppel(caveId: string, fermetureId: string, reservationId: string, b?: Base): Promise<void> {
  if (!estUuid(fermetureId) || !estUuid(reservationId)) return Promise.resolve();
  return avecCave(
    caveId,
    async (tx) => {
      const retires = await tx
        .delete(fermeturesPrevenus)
        .where(and(eq(fermeturesPrevenus.fermetureId, fermetureId), eq(fermeturesPrevenus.reservationId, reservationId), eq(fermeturesPrevenus.moyen, "telephone")))
        .returning({ id: fermeturesPrevenus.id });
      if (retires.length) await tx.insert(journal).values({ caveId, objet: "reservation", objetId: reservationId, action: "fermeture_appel_retire", details: {} });
    },
    b,
  );
}

/** « Réessayer » : le même message, avec le même mot, revient en file. Faux : il est déjà parti, réglé par la cave, ou n'a plus de sens. */
export function reessayerPrevenir(caveId: string, fermetureId: string, reservationId: string, maintenant: Date, b?: Base): Promise<boolean> {
  if (!estUuid(fermetureId) || !estUuid(reservationId)) return Promise.resolve(false);
  return avecCave(
    caveId,
    async (tx) => {
      const sien = tx.select({ id: fermeturesPrevenus.messageId }).from(fermeturesPrevenus).where(and(eq(fermeturesPrevenus.fermetureId, fermetureId), eq(fermeturesPrevenus.reservationId, reservationId)));
      const remis = await tx
        .update(messagesVisiteur)
        // Comme une adresse corrigée (`modifierVisiteur`) : 1 et pas 0, le message reste reconnu comme déjà tenté.
        .set({ etat: "a_envoyer", tentatives: 1, erreur: null })
        .where(and(
          inArray(messagesVisiteur.id, sien),
          // Déjà en file : un second toucher ne change rien, et le dit fait.
          or(inArray(messagesVisiteur.etat, ["a_envoyer", "echec", "simule"]), and(eq(messagesVisiteur.etat, "bloque"), sql`${messagesVisiteur.erreur} is distinct from ${ERREUR_PREVENU}`)),
          messageUtile(tx, maintenant),
        ))
        .returning({ id: messagesVisiteur.id });
      return remis.length > 0;
    },
    b,
  );
}
