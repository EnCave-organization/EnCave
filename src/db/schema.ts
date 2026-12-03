/**
 * Les tables d'EnCave (Drizzle). Toute table qui appartient à une cave porte `cave_id`
 * et est protégée par la sécurité au niveau des lignes de Postgres (migration
 * `0001_cloisonnement.sql`). Les énumérations reprennent `src/domaine/offres/choix.ts`.
 */
import { sql } from "drizzle-orm";
import {
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  index,
} from "drizzle-orm/pg-core";
import { CONFIRMATIONS, ETATS_TEXTE, LANGUES, MODES_PRIX, TYPES_OFFRE } from "@/domaine/offres/choix";

export const langue = pgEnum("langue", LANGUES);
export const typeOffre = pgEnum("type_offre", TYPES_OFFRE);
export const modePrix = pgEnum("mode_prix", MODES_PRIX);
export const confirmation = pgEnum("confirmation", CONFIRMATIONS);
export const etatTexte = pgEnum("etat_texte", ETATS_TEXTE);
export const statutOffre = pgEnum("statut_offre", ["brouillon", "publiee"]);

const horodatage = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** La cave : le compte client d'EnCave (référence, section 9). */
export const caves = pgTable("caves", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  nom: text().notNull(),
  /** Adresse du caveau : lieu de rendez-vous par défaut d'une nouvelle offre (E1.6). */
  adresse: text().notNull(),
  /** Langues que la cave propose aux visiteurs (principe 4). */
  langues: langue().array().notNull(),
  /** Réglages de départ d'une nouvelle offre (E1.2 à E1.10). Modifiables par la cave. */
  offreTypeDefaut: typeOffre().notNull(),
  offreModePrixDefaut: modePrix().notNull(),
  offreDureeMinutesDefaut: integer(),
  offrePersonnesMinDefaut: integer().notNull(),
  offrePersonnesMaxDefaut: integer().notNull(),
  offreConfirmationDefaut: confirmation().notNull(),
  offreDelaiMinHeuresDefaut: integer().notNull(),
  offreAnnulationHeuresDefaut: integer().notNull(),
  /** Âge jusqu'auquel s'applique le tarif enfant (E1.3). */
  ageMaxEnfant: integer().notNull(),
  creeeLe: horodatage(),
});

/** Une offre : ce que la cave vend (E1). */
export const offres = pgTable(
  "offres",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    type: typeOffre().notNull(),
    statut: statutOffre().notNull().default("brouillon"),
    archiveeLe: timestamp({ withTimezone: true }),
    modePrix: modePrix().notNull(),
    prixCentimes: integer(),
    prixEnfantCentimes: integer(),
    dureeMinutes: integer(),
    personnesMin: integer().notNull(),
    personnesMax: integer().notNull(),
    languesParlees: langue().array().notNull(),
    languesPubliees: langue().array().notNull(),
    confirmation: confirmation().notNull(),
    delaiMinHeures: integer().notNull(),
    annulationGratuiteHeures: integer().notNull(),
    lieu: text().notNull().default(""),
    infosPratiques: text().notNull().default(""),
    /** E1.8 — Ce que la cave a dicté, quand l'offre vient d'un message vocal (transcription). */
    dictee: text(),
    creeeLe: horodatage(),
    modifieeLe: horodatage(),
  },
  (t) => [index("offres_cave_idx").on(t.caveId)],
);

/** Titre et description d'une offre dans une langue (E1.7). */
export const offreTextes = pgTable(
  "offre_textes",
  {
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    langue: langue().notNull(),
    titre: text().notNull(),
    description: text().notNull().default(""),
    etat: etatTexte().notNull(),
  },
  (t) => [primaryKey({ columns: [t.offreId, t.langue] })],
);

/** Option payante d'une offre (E1.5). */
export const offreOptions = pgTable(
  "offre_options",
  {
    id: uuid().primaryKey().defaultRandom(),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    nom: text().notNull(),
    prixCentimes: integer().notNull(),
    position: integer().notNull(),
  },
  (t) => [index("offre_options_offre_idx").on(t.offreId)],
);

/** E1.6 — Photos d'une offre. La première (position la plus basse) est la photo principale. */
export const offrePhotos = pgTable(
  "offre_photos",
  {
    id: uuid().primaryKey().defaultRandom(),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    /** Adresse publique du fichier (Vercel Blob). */
    url: text().notNull(),
    position: integer().notNull(),
    ajouteeLe: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("offre_photos_offre_idx").on(t.offreId)],
);

/** Traçabilité (référence, section 9) : toute action est datée et attribuée. */
export const journal = pgTable(
  "journal",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    objet: text().notNull(),
    objetId: uuid().notNull(),
    action: text().notNull(),
    /** La personne qui a agi. Vide tant que la connexion des utilisateurs n'existe pas. */
    auteur: text(),
    details: jsonb().notNull().default(sql`'{}'::jsonb`),
    le: horodatage(),
  },
  (t) => [index("journal_objet_idx").on(t.caveId, t.objet, t.objetId)],
);
