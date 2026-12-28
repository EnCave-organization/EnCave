/** Section 12 — Les fichiers que le propriétaire télécharge : ses offres, ses réservations et ses visiteurs, pour Excel. */
import { dateLocale, heureLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";
import { LIBELLES_MODE_DISPONIBILITE } from "@/domaine/calendrier/choix";
import { champCsv, telephoneCsv, texteCsv } from "@/domaine/csv";
import { LANGUE_DE_SAISIE, LANGUES, LIBELLES_CONFIRMATION, LIBELLES_LANGUE, LIBELLES_MODE_PRIX, LIBELLES_TYPE, type Langue } from "@/domaine/offres/choix";
import { libelleAnnulation, libelleDelai } from "@/domaine/offres/format";
import { texteDans, titreOffre, type Offre } from "@/domaine/offres/regles";
import { LIBELLES_MODE_PAIEMENT } from "@/domaine/paiement/choix";
import { centimesEnTexte } from "@/domaine/paiement/regles";
import { LIBELLES_CANAL, type Canal, type StatutReservation } from "@/domaine/reservations/choix";
import { libelleStatut, type OptionReservee } from "@/domaine/reservations/regles";

export const FICHIERS_EXPORT = ["offres", "reservations", "visiteurs"] as const;
export type FichierExport = (typeof FICHIERS_EXPORT)[number];

/** Une offre et tout ce que la cave y a saisi, créneaux et photos compris. */
export type OffreExportee = Omit<Offre, "id" | "options"> & {
  options: { nom: string; prixCentimes: number }[];
  horaires: { jour: number; heure: string }[];
  dates: { date: DateLocale; heure: string }[];
  /** Les adresses publiques des photos. */
  photos: string[];
};

export type ReservationExportee = {
  numero: number;
  date: DateLocale;
  heure: string;
  offre: string;
  adultes: number;
  enfants: number;
  statut: StatutReservation;
  tenueJusquAu?: Date | null;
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

/** Les langues traduites : cinq colonnes chacune. */
const TRADUCTIONS = LANGUES.filter((l) => l !== LANGUE_DE_SAISIE);

const COLONNES_OFFRES = [
  "Offre", "Description", "Type", "État", "Prix", "Prix CHF", "Prix enfant CHF", "Options", "Durée (minutes)", "Personnes au minimum", "Personnes au maximum",
  "Réservation", "Créneaux réguliers", "Dates", "Confirmation", "Délai avant la visite", "Annulation gratuite jusqu'à", "Paiement", "Acompte %", "Lieu",
  "Infos pratiques", "Langues parlées", "Langues publiées",
  ...TRADUCTIONS.map((l) => LIBELLES_LANGUE[l].toLowerCase()).flatMap((l) => [`Titre en ${l}`, `Description en ${l}`, `Lieu en ${l}`, `Options en ${l}`, `Relecture de l'${l}`]),
  "Photos",
];

const montant = (centimes: number | null) => (centimes === null ? "" : centimesEnTexte(centimes));
const langues = (l: readonly Langue[]) => l.map((x) => LIBELLES_LANGUE[x]).join(", ");

function etatOffre(o: OffreExportee): string {
  if (o.archiveeLe) return `Archivée le ${jour(dateLocale(o.archiveeLe))}`;
  return o.statut === "publiee" ? "Publiée" : "Brouillon";
}

/** « Mardi 17:00 / Samedi 10:00, 14:00 » */
const creneaux = (h: OffreExportee["horaires"]) =>
  JOURS_SEMAINE.map(({ jour: j, nom }) => ({ nom, heures: h.filter((x) => x.jour === j).map((x) => x.heure).sort() }))
    .filter((x) => x.heures.length)
    .map((x) => `${x.nom} ${x.heures.join(", ")}`)
    .join(" / ");

/** Une offre qui change de mode garde ses anciens créneaux en base : ils sortent, mais le fichier dit qu'ils ne servent plus. */
const siUtilise = (o: OffreExportee, mode: OffreExportee["modeDisponibilite"], texte: string) => (texte && o.modeDisponibilite !== mode ? `Ne sert plus : ${texte}` : texte);

export function offresCsv(lignes: OffreExportee[]): string {
  return enCsv([
    COLONNES_OFFRES.map(champCsv),
    ...lignes.map((o) => [
      texteCsv(titreOffre(o) || "Sans titre"),
      texteCsv(texteDans(o, LANGUE_DE_SAISIE)?.description ?? ""),
      LIBELLES_TYPE[o.type],
      etatOffre(o),
      LIBELLES_MODE_PRIX[o.modePrix],
      montant(o.prixCentimes),
      montant(o.prixEnfantCentimes),
      texteCsv(o.options.map((x) => `${x.nom} (${centimesEnTexte(x.prixCentimes)} CHF)`).join(", ")),
      o.dureeMinutes === null ? "" : String(o.dureeMinutes),
      String(o.personnesMin),
      String(o.personnesMax),
      LIBELLES_MODE_DISPONIBILITE[o.modeDisponibilite],
      siUtilise(o, "reguliers", creneaux(o.horaires)),
      siUtilise(o, "dates", o.dates.map((d) => `${d.date} ${d.heure}`).sort().map((d) => `${jour(d.slice(0, 10))}${d.slice(10)}`).join(", ")),
      LIBELLES_CONFIRMATION[o.confirmation],
      libelleDelai(o.delaiMinHeures),
      libelleAnnulation(o.annulationGratuiteHeures),
      LIBELLES_MODE_PAIEMENT[o.modePaiement],
      o.acomptePourcent === null ? "" : String(o.acomptePourcent),
      texteCsv(o.lieu),
      texteCsv(o.infosPratiques),
      langues(o.languesParlees),
      langues(o.languesPubliees),
      ...TRADUCTIONS.flatMap((l) => {
        const t = texteDans(o, l);
        return [t?.titre ?? "", t?.description ?? "", t?.lieu ?? "", (t?.options ?? []).join(", "), t ? (t.etat === "relu" ? "Relu" : "À relire") : ""].map(texteCsv);
      }),
      champCsv(o.photos.join(" ")),
    ]),
  ]);
}

const COLONNES_RESERVATIONS = [
  "N°", "Date", "Heure", "Offre", "Adultes", "Enfants", "Statut", "Motif d'annulation", "Reçue par", "Langue", "Visiteur", "E-mail",
  "Téléphone", "Options", "Prix total CHF", "Remarques", "Note après la visite", "Enregistrée le",
];

export function reservationsCsv(lignes: ReservationExportee[], maintenant = new Date()): string {
  return enCsv([
    COLONNES_RESERVATIONS.map(champCsv),
    ...lignes.map((r) => [
      String(r.numero),
      jour(r.date),
      r.heure,
      texteCsv(r.offre),
      String(r.adultes),
      String(r.enfants),
      libelleStatut(r, maintenant),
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
