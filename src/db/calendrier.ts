/**
 * Lire et écrire le calendrier d'une cave (E2). Tout passe par `avecCave()` :
 * une cave ne voit ni ne touche le calendrier d'une autre.
 * Lecture : une transaction, une requête par table (règle de performance D-057).
 */
import { and, asc, eq, inArray, lt, ne, notInArray, or, sql } from "drizzle-orm";
import { lireAgendas, type AgendaEtat } from "./agendas";
import { avecCave, type Base, type Transaction, estUuid } from "./client";
import { chargerOffres, OffreIntrouvable, type Cave, type OffreEnBase } from "./offres";
import { lireTouchees, type Touchee } from "./prevenir-fermeture";
import { caves, creneauxBloques, evenementsExternes, fermetures, journal, messagesVisiteur, offreDates, offreHoraires, offres, offresIncompatibles, reservations, visiteurs } from "./schema";
import { STATUTS_ANNULES, type Canal, type EtatDevis, type StatutReservation } from "@/domaine/reservations/regles";
import { SESSION_MINUTES } from "@/domaine/paiement/regles";
import { libelleJour } from "@/domaine/calendrier/format";
import { MODES_DISPONIBILITE, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { ajouterJours, estDateLocale, estHeureLocale, instantDepuis, type DateLocale, type HeureLocale } from "@/domaine/calendrier/heure";
import {
  heuresDuJour,
  MESSAGES_CALENDRIER,
  paireOrdonnee,
  verifierDateOffre,
  verifierFermeture,
  verifierHoraire,
  type Contexte,
  type Disponibilites,
  type Fermeture,
} from "@/domaine/calendrier/regles";

/** Une saisie refusée par une règle du calendrier : le message est pour la cave. */
export class SaisieCalendrierRefusee extends Error {}

export type DateOffreEnBase = { id: string; offreId: string; date: DateLocale; heure: HeureLocale };
export type CalendrierEnBase = Omit<Disponibilites, "dates"> & { dates: DateOffreEnBase[] };

/** Le contexte de calcul des créneaux d'une cave à un instant. */
export function contexteDe(cave: Pick<Cave, "offreDureeMinutesDefaut">, maintenant: Date): Contexte {
  return { maintenant, dureeParDefautMinutes: cave.offreDureeMinutesDefaut };
}

async function noter(tx: Transaction, caveId: string, objet: "offre" | "fermeture", objetId: string, action: string, details: object = {}) {
  await tx.insert(journal).values({ caveId, objet, objetId, action, details });
}

/** E8 — Un paiement en ligne jamais fini ne tient plus sa place après son délai. */
const paiementEchu = sql`(${reservations.statut} = 'a_payer' and ${reservations.tenueJusquAu} < now())`;

/** Une réservation qui compte encore : ni annulée, ni en paiement abandonné. La même règle que `compteEncore`, pour la base. */
export const quiCompte = and(notInArray(reservations.statut, [...STATUTS_ANNULES]), sql`not ${paiementEchu}`)!;

/** E8 — Paiement abandonné pour de bon : la page Stripe est refermée, le visiteur ne peut plus payer. Entre-temps, il le peut encore. */
const pageRefermee = sql<boolean>`coalesce(${reservations.statut} = 'a_payer' and ${reservations.tenueJusquAu} < now() - make_interval(mins => ${SESSION_MINUTES}), false)`;

/** Une réservation qui peut encore donner lieu à une visite, même si sa place n'est plus tenue : pour prévenir d'un doublon. */
export const peutEncoreVenir = and(notInArray(reservations.statut, [...STATUTS_ANNULES]), sql`not ${pageRefermee}`)!;

/** E3.2 — Les places prises, par créneau : une seule requête, déjà additionnée par la base. */
export async function placesReservees(tx: Transaction, exclure?: string) {
  const personnes = sql<number>`sum(${reservations.adultes} + ${reservations.enfants})::int`;
  return tx
    .select({ offreId: reservations.offreId, date: reservations.date, heure: reservations.heure, personnes })
    .from(reservations)
    .where(exclure ? and(quiCompte, ne(reservations.id, exclure)) : quiCompte)
    .groupBy(reservations.offreId, reservations.date, reservations.heure);
}

/** E2.4 — Une visite encore attendue : à venir, ni annulée, ni déjà pointée, ni en paiement abandonné. */
const encoreAttendue = (maintenant: Date) =>
  and(
    sql`(${reservations.date} + ${reservations.heure}::time) at time zone 'Europe/Zurich' > ${maintenant.toISOString()}::timestamptz`,
    notInArray(reservations.statut, [...STATUTS_ANNULES, "venue", "absente"]),
    sql`not ${paiementEchu}`,
  );

/** Tout ce qu'il faut pour calculer les créneaux d'une cave. `exclure` : une réservation qu'on modifie ne compte pas contre elle-même. `jusquAu` : dernier jour utile ; on garde aussi les rendez-vous du lendemain, une visite peut passer minuit. */
export async function lireDisponibilites(tx: Transaction, exclure?: string, jusquAu?: DateLocale): Promise<CalendrierEnBase> {
  // Une requête par table, l'une après l'autre : une transaction n'a qu'une connexion.
  const horaires = await tx.select().from(offreHoraires).orderBy(asc(offreHoraires.heure));
  const dates = await tx.select().from(offreDates).orderBy(asc(offreDates.date), asc(offreDates.heure));
  const ferm = await tx.select().from(fermetures).orderBy(asc(fermetures.du));
  const blocages = await tx.select().from(creneauxBloques);
  const paires = await tx.select().from(offresIncompatibles);
  // E2.6 — Les rendez-vous des agendas reliés : une requête de plus, sans les adresses.
  const externes = await tx
    .select({ agendaId: evenementsExternes.agendaId, uid: evenementsExternes.uid, debut: evenementsExternes.debut, fin: evenementsExternes.fin, journeeEntiere: evenementsExternes.journeeEntiere, titre: evenementsExternes.titre })
    .from(evenementsExternes)
    .where(jusquAu ? lt(evenementsExternes.debut, instantDepuis(ajouterJours(jusquAu, 2), "00:00")!) : undefined)
    .orderBy(asc(evenementsExternes.debut));
  return {
    horaires: horaires.map((h) => ({ offreId: h.offreId, jour: h.jour, heure: h.heure })),
    dates: dates.map((d) => ({ id: d.id, offreId: d.offreId, date: d.date, heure: d.heure })),
    fermetures: ferm.map((f) => ({ id: f.id, du: f.du, au: f.au, motif: f.motif })),
    blocages: blocages.map((b) => ({ offreId: b.offreId, date: b.date, heure: b.heure, motif: b.motif })),
    incompatibles: paires.map((p) => [p.offreA, p.offreB] as [string, string]),
    reservations: await placesReservees(tx, exclure),
    externes,
  };
}

/** Une réservation telle que l'agenda la montre dans son créneau. */
export type ReservationAgenda = { modifieeLe: Date; email: string | null; telephone: string | null; id: string; offreId: string; date: string; heure: string; nom: string; personnes: number; statut: StatutReservation; canal: Canal; vueLe: Date | null; devis: EtatDevis | null };

/**
 * Les offres de la cave et tout leur calendrier, en une seule transaction.
 * `exclure` : la réservation qu'on modifie ; `reservationsDes` : les jours dont l'agenda montre les réservations une à une ;
 * `fermeesDes` : rend aussi les réservations qui tombent dans une fermeture, après cet instant.
 */
export function chargerCalendrier(
  caveId: string,
  b?: Base,
  opts: { exclure?: string; reservationsDes?: string[]; avecAgendas?: boolean; fermeesDes?: Date } = {},
): Promise<{ offres: OffreEnBase[]; dispo: CalendrierEnBase; reservations: ReservationAgenda[]; fermees: Touchee[]; agendas: AgendaEtat[] }> {
  return avecCave(
    caveId,
    async (tx) => {
      const liste = await chargerOffres(tx);
      const dispo = await lireDisponibilites(tx, opts.exclure);
      const jours = (opts.reservationsDes ?? []).filter(Boolean);
      const detail = jours.length
        ? await tx
            .select({
              id: reservations.id,
              offreId: reservations.offreId,
              date: reservations.date,
              heure: reservations.heure,
              nom: visiteurs.nom,
              modifieeLe: reservations.modifieeLe,
              email: visiteurs.email,
              telephone: visiteurs.telephone,
              personnes: sql<number>`(${reservations.adultes} + ${reservations.enfants})::int`,
              statut: reservations.statut,
              canal: reservations.canal,
              vueLe: reservations.vueLe,
              devis: reservations.devis,
            })
            .from(reservations)
            .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
            .where(and(inArray(reservations.date, jours), quiCompte))
            .orderBy(asc(reservations.creeeLe))
        : [];
      const fermees = opts.fermeesDes && dispo.fermetures.length
        ? await lireTouchees(tx, encoreAttendue(opts.fermeesDes))
        : [];
      // E2.6 — L'état des agendas reliés, dans la même transaction (l'Agenda dit quand ils ont été lus).
      const agendas = opts.avecAgendas ? await lireAgendas(tx) : [];
      return { offres: liste, dispo, reservations: detail, fermees, agendas };
    },
    b,
  );
}

/** Les réservations qui tiennent des places sur un créneau, avec de quoi prévenir leur visiteur. */
async function reservationsTenues(tx: Transaction, offreId: string, date: string, heure: string) {
  return tx
    .select({ id: reservations.id, langue: reservations.langue, email: visiteurs.email, telephone: visiteurs.telephone, jamaisPayee: pageRefermee })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(and(eq(reservations.offreId, offreId), eq(reservations.date, date), eq(reservations.heure, heure), notInArray(reservations.statut, [...STATUTS_ANNULES])));
}

async function offreDeLaCave(tx: Transaction, offreId: string) {
  if (!estUuid(offreId)) throw new OffreIntrouvable();
  const [o] = await tx.select().from(offres).where(eq(offres.id, offreId));
  if (!o) throw new OffreIntrouvable();
  return o;
}

/** E2.1 à E2.3 — Choisir le mode : réguliers, dates précises, sur demande. */
export function changerModeDisponibilite(caveId: string, offreId: string, mode: ModeDisponibilite, b?: Base): Promise<void> {
  if (!MODES_DISPONIBILITE.includes(mode)) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.mode));
  return avecCave(
    caveId,
    async (tx) => {
      const o = await offreDeLaCave(tx, offreId);
      if (o.modeDisponibilite === mode) return;
      await tx.update(offres).set({ modeDisponibilite: mode, modifieeLe: new Date() }).where(eq(offres.id, offreId));
      await noter(tx, caveId, "offre", offreId, "mode_disponibilite", { mode });
    },
    b,
  );
}

/** E2.1 — Cocher ou décocher une heure un jour de la semaine. Rend `true` si l'horaire existe après coup. */
export function basculerHoraire(caveId: string, offreId: string, jour: number, heure: string, b?: Base): Promise<boolean> {
  const refus = verifierHoraire(jour, heure);
  if (refus) return Promise.reject(new SaisieCalendrierRefusee(refus));
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      const ou = and(eq(offreHoraires.offreId, offreId), eq(offreHoraires.jour, jour), eq(offreHoraires.heure, heure));
      const retires = await tx.delete(offreHoraires).where(ou).returning({ id: offreHoraires.id });
      if (retires.length) {
        await noter(tx, caveId, "offre", offreId, "horaire_retire", { jour, heure });
        return false;
      }
      await tx.insert(offreHoraires).values({ offreId, caveId, jour, heure }).onConflictDoNothing();
      await noter(tx, caveId, "offre", offreId, "horaire_ajoute", { jour, heure });
      return true;
    },
    b,
  );
}

/** E2.1 — Ajouter une heure à plusieurs jours d'un coup (« du mardi au samedi, 10h »). */
export function ajouterHoraires(caveId: string, offreId: string, jours: number[], heure: string, b?: Base): Promise<void> {
  if (!jours.length) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.jour));
  const refus = jours.map((j) => verifierHoraire(j, heure)).find(Boolean);
  if (refus) return Promise.reject(new SaisieCalendrierRefusee(refus));
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      await tx.insert(offreHoraires).values(jours.map((jour) => ({ offreId, caveId, jour, heure }))).onConflictDoNothing();
      await noter(tx, caveId, "offre", offreId, "horaires_ajoutes", { jours, heure });
    },
    b,
  );
}

/**
 * D-099, troisième pas — Remplacer tous les horaires réguliers d'une offre par « ces jours à ces heures », en une
 * transaction : tout est vérifié avant d'écrire, et les anciens horaires ne partent qu'avec les nouveaux.
 */
export function remplacerHoraires(caveId: string, offreId: string, jours: number[], heures: string[], b?: Base): Promise<void> {
  const joursUniques = [...new Set(jours)].sort((x, y) => x - y);
  const heuresUniques = [...new Set(heures)].sort();
  if (!joursUniques.length) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.jour));
  if (!heuresUniques.length) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.heure));
  const refus = joursUniques.flatMap((j) => heuresUniques.map((h) => verifierHoraire(j, h))).find(Boolean);
  if (refus) return Promise.reject(new SaisieCalendrierRefusee(refus));
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      await tx.delete(offreHoraires).where(eq(offreHoraires.offreId, offreId));
      await tx.insert(offreHoraires).values(joursUniques.flatMap((jour) => heuresUniques.map((heure) => ({ offreId, caveId, jour, heure }))));
      await noter(tx, caveId, "offre", offreId, "horaires_remplaces", { jours: joursUniques, heures: heuresUniques });
    },
    b,
  );
}

/** E2.2 — Ajouter une date précise (à venir, et qui existe en heure suisse). */
export function ajouterDateOffre(caveId: string, offreId: string, date: string, heure: string, maintenant: Date, b?: Base): Promise<void> {
  const refus = verifierDateOffre(date, heure, maintenant);
  if (refus) return Promise.reject(new SaisieCalendrierRefusee(refus));
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      await tx.insert(offreDates).values({ offreId, caveId, date, heure }).onConflictDoNothing();
      await noter(tx, caveId, "offre", offreId, "date_ajoutee", { date, heure });
    },
    b,
  );
}

export function retirerDateOffre(caveId: string, offreId: string, dateId: string, b?: Base): Promise<void> {
  if (!estUuid(dateId)) return Promise.reject(new OffreIntrouvable());
  return avecCave(
    caveId,
    async (tx) => {
      // Les mêmes verrous qu'une réservation, dans le même ordre : personne ne réserve, ne reprend ni ne paie en retard cette date pendant qu'on la retire.
      await tx.select({ id: offres.id }).from(offres).where(eq(offres.id, offreId)).for("update");
      await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, caveId)).for("no key update");
      const [d] = await tx.select().from(offreDates).where(and(eq(offreDates.id, dateId), eq(offreDates.offreId, offreId)));
      if (!d) throw new OffreIntrouvable();
      // Page de paiement refermée : ce visiteur ne viendra pas, la date peut partir sans attendre la tâche du soir.
      if ((await reservationsTenues(tx, offreId, d.date, d.heure)).some((r) => !r.jamaisPayee)) throw new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.dateReservee);
      await tx.delete(offreDates).where(eq(offreDates.id, dateId));
      await noter(tx, caveId, "offre", offreId, "date_retiree", { date: d.date, heure: d.heure });
    },
    b,
  );
}

/** Glisser une date précise vers un autre jour : même heure, la nouvelle date doit être à venir et libre. */
export function deplacerDateOffre(
  caveId: string,
  offreId: string,
  dateId: string,
  nouvelleDate: string,
  maintenant: Date,
  b?: Base,
): Promise<void> {
  if (!estUuid(dateId)) return Promise.reject(new OffreIntrouvable());
  return avecCave(
    caveId,
    async (tx) => {
      const [d] = await tx.select().from(offreDates).where(and(eq(offreDates.id, dateId), eq(offreDates.offreId, offreId)));
      if (!d) throw new OffreIntrouvable();
      if (d.date === nouvelleDate) return;
      const ancienDebut = instantDepuis(d.date, d.heure);
      if (!ancienDebut || ancienDebut <= maintenant) throw new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.creneauPasse);
      const refus = verifierDateOffre(nouvelleDate, d.heure, maintenant);
      if (refus) throw new SaisieCalendrierRefusee(refus);
      const [deja] = await tx
        .select({ id: offreDates.id })
        .from(offreDates)
        .where(and(eq(offreDates.offreId, offreId), eq(offreDates.date, nouvelleDate), eq(offreDates.heure, d.heure)));
      if (deja) throw new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.dejaCetteDate);
      await tx.update(offreDates).set({ date: nouvelleDate }).where(eq(offreDates.id, dateId));
      await noter(tx, caveId, "offre", offreId, "date_deplacee", { de: d.date, vers: nouvelleDate, heure: d.heure });
      // E3 (D-062) : les réservations suivent leur date, et chaque visiteur est prévenu (message envoyé par E4).
      const tenues = await reservationsTenues(tx, offreId, d.date, d.heure);
      if (tenues.length) {
        const ids = tenues.map((r) => r.id);
        await tx.update(reservations).set({ date: nouvelleDate, modifieeLe: new Date() }).where(inArray(reservations.id, ids));
        const changement = `déplacée au ${libelleJour(nouvelleDate, { debutDePhrase: false })}, ${d.heure}`;
        await tx.insert(journal).values(tenues.map((r) => ({ caveId, objet: "reservation", objetId: r.id, action: "deplacee", details: { changements: [changement], par: "cave" } })));
        // Page de paiement refermée : on n'annonce rien pour une visite jamais payée. Tant qu'elle est ouverte, le visiteur peut encore payer : il doit savoir que la date a changé.
        const aPrevenir = tenues.filter((r) => !r.jamaisPayee && (r.email || r.telephone));
        if (aPrevenir.length) {
          await tx.insert(messagesVisiteur).values(
            aPrevenir.map((r) => ({ caveId, reservationId: r.id, type: "modification" as const, langue: r.langue, details: { de: d.date, vers: nouvelleDate, heure: d.heure } })),
          );
        }
      }
    },
    b,
  );
}

/** E2.4 — Une fermeture pour toute la cave (vendanges, vacances, jours fériés). */
/**
 * E2.4 — Fermer des jours. Les réservations déjà prises ces jours-là ne sont pas annulées :
 * on rend leur nombre pour que la cave le voie tout de suite (campagne métier du 3.12.2026).
 */
export function ajouterFermeture(caveId: string, f: Omit<Fermeture, "id">, b?: Base, maintenant = new Date()): Promise<{ id: string; reservations: number }> {
  const saisie = { ...f, motif: f.motif.trim() };
  const refus = verifierFermeture(saisie);
  if (refus) return Promise.reject(new SaisieCalendrierRefusee(refus));
  return avecCave(
    caveId,
    async (tx) => {
      // Le même envoi reçu deux fois (réseau coupé, puis réessai) : une seule fermeture. Le verrou fait attendre le second.
      await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, caveId)).for("no key update");
      const [deja] = await tx.select({ id: fermetures.id }).from(fermetures)
        .where(and(eq(fermetures.du, saisie.du), eq(fermetures.au, saisie.au), eq(fermetures.motif, saisie.motif)));
      const id = deja?.id ?? (await tx.insert(fermetures).values({ caveId, ...saisie }).returning({ id: fermetures.id }))[0].id;
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(reservations)
        .where(and(sql`${reservations.date} between ${saisie.du} and ${saisie.au}`, encoreAttendue(maintenant)));
      if (!deja) await noter(tx, caveId, "fermeture", id, "ajoutee", { ...saisie, reservations: n });
      return { id, reservations: n };
    },
    b,
  );
}

export function retirerFermeture(caveId: string, fermetureId: string, b?: Base): Promise<void> {
  if (!estUuid(fermetureId)) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.fermetureInconnue));
  return avecCave(
    caveId,
    async (tx) => {
      const [f] = await tx.delete(fermetures).where(eq(fermetures.id, fermetureId)).returning();
      if (!f) throw new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.fermetureInconnue);
      await noter(tx, caveId, "fermeture", fermetureId, "retiree", { du: f.du, au: f.au, motif: f.motif });
    },
    b,
  );
}

/** E2.7 — Bloquer un créneau existant et à venir. Les personnes déjà inscrites restent. */
export function bloquerCreneau(
  caveId: string,
  offreId: string,
  date: string,
  heure: string,
  motif: string,
  maintenant: Date,
  b?: Base,
): Promise<void> {
  if (!estDateLocale(date) || !estHeureLocale(heure)) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.date));
  const debut = instantDepuis(date, heure);
  if (!debut || debut <= maintenant) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.creneauPasse));
  return avecCave(
    caveId,
    async (tx) => {
      const o = await offreDeLaCave(tx, offreId);
      const horaires = await tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, offreId));
      const dates = await tx.select().from(offreDates).where(eq(offreDates.offreId, offreId));
      const heures = heuresDuJour({ id: offreId, modeDisponibilite: o.modeDisponibilite }, date, { horaires, dates });
      if (!heures.includes(heure)) throw new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.pasDeCreneau);
      await tx.insert(creneauxBloques).values({ offreId, caveId, date, heure, motif: motif.trim() }).onConflictDoNothing();
      await noter(tx, caveId, "offre", offreId, "creneau_bloque", { date, heure, motif });
    },
    b,
  );
}

export function debloquerCreneau(caveId: string, offreId: string, date: string, heure: string, b?: Base): Promise<void> {
  if (!estDateLocale(date) || !estHeureLocale(heure)) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.date));
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      const retires = await tx
        .delete(creneauxBloques)
        .where(and(eq(creneauxBloques.offreId, offreId), eq(creneauxBloques.date, date), eq(creneauxBloques.heure, heure)))
        .returning({ id: creneauxBloques.id });
      if (retires.length) await noter(tx, caveId, "offre", offreId, "creneau_debloque", { date, heure });
    },
    b,
  );
}

/**
 * Règle E2 — Les offres qui ne peuvent pas avoir lieu en même temps que celle-ci.
 * `affichees` : celles que l'écran montrait cochées. Seul ce que la cave a coché ou décoché change : un choix fait
 * dans un autre onglet, ou avec une offre archivée que l'écran ne montre pas, reste. Sans elle, la liste est remplacée.
 */
export function definirIncompatibles(caveId: string, offreId: string, autres: string[], b?: Base, affichees?: string[]): Promise<void> {
  const ids = [...new Set(autres)];
  if (ids.includes(offreId)) return Promise.reject(new SaisieCalendrierRefusee(MESSAGES_CALENDRIER.soiMeme));
  if (!ids.every(estUuid)) return Promise.reject(new OffreIntrouvable());
  return avecCave(
    caveId,
    async (tx) => {
      await offreDeLaCave(tx, offreId);
      if (ids.length) {
        const trouvees = await tx.select({ id: offres.id }).from(offres).where(inArray(offres.id, ids));
        if (trouvees.length !== ids.length) throw new OffreIntrouvable();
      }
      const deLOffre = or(eq(offresIncompatibles.offreA, offreId), eq(offresIncompatibles.offreB, offreId));
      const retirees = affichees?.filter((id) => estUuid(id) && !ids.includes(id));
      const ajoutees = affichees ? ids.filter((id) => !affichees.includes(id)) : ids;
      if (!retirees || retirees.length) {
        await tx
          .delete(offresIncompatibles)
          .where(and(deLOffre, retirees && or(inArray(offresIncompatibles.offreA, retirees), inArray(offresIncompatibles.offreB, retirees))));
      }
      if (ajoutees.length) {
        await tx
          .insert(offresIncompatibles)
          .values(
            ajoutees.map((autre) => {
              const [offreA, offreB] = paireOrdonnee(offreId, autre);
              return { caveId, offreA, offreB };
            }),
          )
          .onConflictDoNothing();
      }
      const paires = await tx.select().from(offresIncompatibles).where(deLOffre);
      await noter(tx, caveId, "offre", offreId, "incompatibles", { offres: paires.map((p) => (p.offreA === offreId ? p.offreB : p.offreA)) });
    },
    b,
  );
}
