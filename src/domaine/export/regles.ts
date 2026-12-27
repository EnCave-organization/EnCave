/** Section 12 — Les fichiers que le propriétaire télécharge : ses réservations et ses visiteurs, pour Excel. */
import { dateLocale, heureLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { champCsv, telephoneCsv, texteCsv } from "@/domaine/csv";
import { LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { centimesEnTexte } from "@/domaine/paiement/regles";
import { LIBELLES_CANAL, LIBELLES_STATUT, type Canal, type StatutReservation } from "@/domaine/reservations/choix";
import type { OptionReservee } from "@/domaine/reservations/regles";

export type FichierExport = "reservations" | "visiteurs";

export type ReservationExportee = {
  numero: number;
  date: DateLocale;
  heure: string;
  offre: string;
  adultes: number;
  enfants: number;
  statut: StatutReservation;
  motifAnnulation: string | null;
  canal: Canal;
  langue: Langue;
  nom: string;
  email: string | null;
  telephone: string | null;
  options: OptionReservee[];
  montantCentimes: number | null;
  remarques: string;
  noteApres: string;
  creeeLe: Date;
};

export type VisiteurExporte = {
  nom: string;
  email: string | null;
  telephone: string | null;
  langue: Langue;
  nbReservations: number;
  derniere: DateLocale | null;
  /** Le dernier accord pour les nouvelles : la preuve demandée par la nLPD. */
  accord: { le: Date; canal: Canal; texte: string } | null;
  creeLe: Date;
};

/** « 2026-12-08 » → « 08.12.2026 » */
const jour = (d: DateLocale) => d.split("-").reverse().join(".");
const instant = (d: Date) => `${jour(dateLocale(d))} ${heureLocale(d)}`;
const enCsv = (lignes: string[][]) => lignes.map((l) => l.join(";") + "\r\n").join("");

const COLONNES_RESERVATIONS = [
  "N°", "Date", "Heure", "Offre", "Adultes", "Enfants", "Statut", "Motif d'annulation", "Reçue par", "Langue", "Visiteur", "E-mail",
  "Téléphone", "Options", "Prix total CHF", "Remarques", "Note après la visite", "Enregistrée le",
];

export function reservationsCsv(lignes: ReservationExportee[]): string {
  return enCsv([
    COLONNES_RESERVATIONS.map(champCsv),
    ...lignes.map((r) => [
      String(r.numero),
      jour(r.date),
      r.heure,
      texteCsv(r.offre),
      String(r.adultes),
      String(r.enfants),
      LIBELLES_STATUT[r.statut],
      texteCsv(r.motifAnnulation ?? ""),
      LIBELLES_CANAL[r.canal],
      LIBELLES_LANGUE[r.langue],
      texteCsv(r.nom),
      texteCsv(r.email ?? ""),
      telephoneCsv(r.telephone),
      texteCsv(r.options.filter((o) => o.quantite > 0).map((o) => `${o.quantite} × ${o.nom}`).join(", ")),
      r.montantCentimes === null ? "" : centimesEnTexte(r.montantCentimes),
      texteCsv(r.remarques),
      texteCsv(r.noteApres),
      instant(r.creeeLe),
    ]),
  ]);
}

const COLONNES_VISITEURS = [
  "Nom", "E-mail", "Téléphone", "Langue", "Réservations", "Dernière ou prochaine visite", "D'accord pour recevoir des nouvelles", "Accord donné le",
  "Accord donné par", "Texte accepté", "Fiche créée le",
];

export function visiteursCsv(lignes: VisiteurExporte[]): string {
  return enCsv([
    COLONNES_VISITEURS.map(champCsv),
    ...lignes.map((v) => [
      texteCsv(v.nom),
      texteCsv(v.email ?? ""),
      telephoneCsv(v.telephone),
      LIBELLES_LANGUE[v.langue],
      String(v.nbReservations),
      v.derniere ? jour(v.derniere) : "",
      v.accord ? "Oui" : "Non",
      v.accord ? instant(v.accord.le) : "",
      v.accord ? LIBELLES_CANAL[v.accord.canal] : "",
      texteCsv(v.accord?.texte ?? ""),
      instant(v.creeLe),
    ]),
  ]);
}

export const nomFichier = (slug: string, fichier: FichierExport, maintenant: Date) => `encave-${slug}-${fichier}-${dateLocale(maintenant)}.csv`;
