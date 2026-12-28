/**
 * Référence, section 12 — Les données que le propriétaire télécharge depuis « Mon compte ».
 * La lecture et sa ligne de journal vont ensemble : pas de fichier sans trace. Aucune coupe à 200 lignes, tout sort.
 */
import { and, asc, desc, eq, notInArray, sql } from "drizzle-orm";
import type { FichierExport, OffreExportee, ReservationExportee, VisiteurExporte } from "@/domaine/export/regles";
import { LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { STATUTS_ANNULES, type OptionReservee } from "@/domaine/reservations/regles";
import { avecCave, type Base, type Transaction } from "./client";
import { sansSecrets } from "./donnees-cave";
import { chargerOffres } from "./offres";
import { accordsNouvelles, journal, offreDates, offreHoraires, offreTextes, reservations, visiteurs } from "./schema";

/** Combien de lignes sont sorties et dans quel fichier, jamais qui s'y trouve. L'auteur est posé par `avecCave`. */
const noterTelechargement = (tx: Transaction, caveId: string, fichier: FichierExport, lignes: number) =>
  tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "donnees_telechargees", details: { fichier, lignes, par: "cave" } });

/** Toutes les offres, brouillons et archivées comprises. */
export function lireExportOffres(caveId: string, b?: Base): Promise<OffreExportee[]> {
  return avecCave(
    caveId,
    async (tx) => {
      const offres = await chargerOffres(tx);
      const horaires = await tx.select({ offreId: offreHoraires.offreId, jour: offreHoraires.jour, heure: offreHoraires.heure }).from(offreHoraires);
      const dates = await tx.select({ offreId: offreDates.offreId, date: offreDates.date, heure: offreDates.heure }).from(offreDates);
      await noterTelechargement(tx, caveId, "offres", offres.length);
      const lignes: OffreExportee[] = offres.map((o) => ({
        ...o,
        horaires: horaires.filter((h) => h.offreId === o.id),
        dates: dates.filter((d) => d.offreId === o.id),
        photos: o.photos.map((p) => p.url),
      }));
      return sansSecrets(lignes) as OffreExportee[];
    },
    b,
  );
}

export function lireExportReservations(caveId: string, b?: Base): Promise<ReservationExportee[]> {
  return avecCave(
    caveId,
    async (tx) => {
      const lignes = await tx
        .select({
          numero: reservations.numero,
          date: reservations.date,
          heure: reservations.heure,
          offre: sql<string>`coalesce(${offreTextes.titre}, 'Sans titre')`,
          adultes: reservations.adultes,
          enfants: reservations.enfants,
          statut: reservations.statut,
          tenueJusquAu: reservations.tenueJusquAu,
          motifAnnulation: reservations.motifAnnulation,
          canal: reservations.canal,
          langue: reservations.langue,
          nom: visiteurs.nom,
          email: visiteurs.email,
          telephone: visiteurs.telephone,
          options: sql<OptionReservee[]>`${reservations.options}`,
          montantCentimes: reservations.montantCentimes,
          remarques: reservations.remarques,
          noteApres: reservations.noteApres,
          creeeLe: reservations.creeeLe,
        })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .leftJoin(offreTextes, and(eq(offreTextes.offreId, reservations.offreId), eq(offreTextes.langue, LANGUE_DE_SAISIE)))
        .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.numero));
      await noterTelechargement(tx, caveId, "reservations", lignes.length);
      return sansSecrets(lignes) as ReservationExportee[];
    },
    b,
  );
}

export function lireExportVisiteurs(caveId: string, b?: Base): Promise<VisiteurExporte[]> {
  return avecCave(
    caveId,
    async (tx) => {
      // Un visiteur effacé se reconnaît au journal, jamais à son nom : quelqu'un peut avoir été noté « Visiteur effacé ».
      const effaces = tx.select({ id: journal.objetId }).from(journal).where(and(eq(journal.objet, "visiteur"), eq(journal.action, "visiteur_efface")));
      const fiches = await tx.select().from(visiteurs).where(notInArray(visiteurs.id, effaces)).orderBy(asc(visiteurs.nom), asc(visiteurs.creeLe));
      // Les mêmes comptes que `listerVisiteurs` : toutes les réservations, et la dernière qui n'est pas annulée.
      const comptes = await tx
        .select({
          id: reservations.visiteurId,
          n: sql<number>`count(*)::int`,
          derniere: sql<string | null>`(max(${reservations.date}) filter (where ${notInArray(reservations.statut, [...STATUTS_ANNULES])}))::text`,
        })
        .from(reservations)
        .groupBy(reservations.visiteurId);
      const accords = await tx
        .selectDistinctOn([accordsNouvelles.visiteurId], { id: accordsNouvelles.visiteurId, le: accordsNouvelles.donneLe, canal: accordsNouvelles.canal, texte: accordsNouvelles.texte })
        .from(accordsNouvelles)
        .orderBy(accordsNouvelles.visiteurId, desc(accordsNouvelles.donneLe));
      await noterTelechargement(tx, caveId, "visiteurs", fiches.length);
      const compteDe = new Map(comptes.map((c) => [c.id, c]));
      const accordDe = new Map(accords.map(({ id, ...accord }) => [id, accord]));
      const lignes: VisiteurExporte[] = fiches.map((v) => ({
        nom: v.nom,
        email: v.email,
        telephone: v.telephone,
        langue: v.langue,
        nbReservations: compteDe.get(v.id)?.n ?? 0,
        derniere: compteDe.get(v.id)?.derniere ?? null,
        accord: accordDe.get(v.id) ?? null,
        creeLe: v.creeLe,
      }));
      return sansSecrets(lignes) as VisiteurExporte[];
    },
    b,
  );
}
