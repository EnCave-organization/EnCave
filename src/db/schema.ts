/**
 * Les tables d'EnCave (Drizzle). Toute table qui appartient à une cave porte `cave_id`
 * et est protégée par la sécurité au niveau des lignes de Postgres (migration
 * `0001_cloisonnement.sql`). Les énumérations reprennent `src/domaine/offres/choix.ts`.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  jsonb,
  pgSequence,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  index,
  smallint,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { MODES_DISPONIBILITE, MOYENS_PREVENIR } from "@/domaine/calendrier/choix";
import { CANAUX, ETATS_DEVIS, PREMIER_NUMERO_RESERVATION, STATUTS_RESERVATION, TYPES_MESSAGE } from "@/domaine/reservations/choix";
import { CONFIRMATIONS, ETATS_TEXTE, LANGUES, MODES_PRIX, TYPES_OFFRE } from "@/domaine/offres/choix";
import { ETATS_ENVOI, TYPES_MESSAGE_CAVE } from "@/domaine/notifications/choix";
import { ROLES } from "@/domaine/connexion/choix";
import { ORIGINES_CAVE } from "@/domaine/inscription/choix";
import { CANAUX_DEMANDE, CATEGORIES, ETATS_DEMANDE } from "@/domaine/demandes/choix";
import { ERREURS_AGENDA } from "@/domaine/agendas/choix";
import { ETATS_PAIEMENT, FOURNISSEURS_PAIEMENT, MODES_PAIEMENT, MOYENS_PAIEMENT, SENS_PAIEMENT } from "@/domaine/paiement/choix";
import { ENVIRONNEMENTS } from "@/lib/environnement";

export const langue = pgEnum("langue", LANGUES);
export const typeOffre = pgEnum("type_offre", TYPES_OFFRE);
export const modePrix = pgEnum("mode_prix", MODES_PRIX);
export const confirmation = pgEnum("confirmation", CONFIRMATIONS);
export const etatTexte = pgEnum("etat_texte", ETATS_TEXTE);
export const statutOffre = pgEnum("statut_offre", ["brouillon", "publiee"]);
export const modeDisponibilite = pgEnum("mode_disponibilite", MODES_DISPONIBILITE);
export const statutReservation = pgEnum("statut_reservation", STATUTS_RESERVATION);
export const canal = pgEnum("canal", CANAUX);
export const etatDevis = pgEnum("etat_devis", ETATS_DEVIS);
export const typeMessage = pgEnum("type_message", TYPES_MESSAGE);
export const etatEnvoi = pgEnum("etat_envoi", ETATS_ENVOI);
export const typeAlerte = pgEnum("type_alerte", TYPES_MESSAGE_CAVE);
export const roleMembre = pgEnum("role_membre", ROLES);
export const etatDemande = pgEnum("etat_demande", ETATS_DEMANDE);
export const canalDemande = pgEnum("canal_demande", CANAUX_DEMANDE);
export const categorieDemande = pgEnum("categorie_demande", CATEGORIES);
export const modePaiement = pgEnum("mode_paiement", MODES_PAIEMENT);
export const moyenPaiement = pgEnum("moyen_paiement", MOYENS_PAIEMENT);
export const sensPaiement = pgEnum("sens_paiement", SENS_PAIEMENT);
export const etatPaiement = pgEnum("etat_paiement", ETATS_PAIEMENT);
export const erreurAgenda = pgEnum("erreur_agenda", ERREURS_AGENDA);
export const fournisseurPaiement = pgEnum("fournisseur_paiement", FOURNISSEURS_PAIEMENT);
export const origineCave = pgEnum("origine_cave", ORIGINES_CAVE);

const horodatage = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/** La cave : le compte client d'EnCave (référence, section 9). */
export const caves = pgTable("caves", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  nom: text().notNull(),
  /** Adresse de la cave : lieu de rendez-vous par défaut d'une nouvelle offre (E1.6). */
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
  /** E2 — Jusqu'à combien de jours à l'avance les créneaux sont proposés. */
  horizonJours: integer().notNull(),
  /** E3 — Combien d'heures une demande tient ses places avant que la cave soit relancée (référence : 48). */
  demandeDelaiHeures: integer().notNull(),
  /** E4.4 — Où la cave reçoit ses alertes ; aussi l'adresse de réponse de ses messages. Vide : aucune alerte. */
  email: text(),
  /** E4.3 — Le numéro que le visiteur appelle quand il est trop tard pour changer en ligne. */
  telephone: text(),
  /** E4.6 — La signature des messages (« Pierre et Claire »). Vide : le nom de la cave. */
  signature: text().notNull().default(""),
  /** E4.4 et E4.5 — Les alertes que la cave reçoit par e-mail. */
  alertes: typeAlerte().array().notNull().default(sql`'{nouvelle,modification,annulation,demande,resume}'::type_alerte[]`),
  /** E4.8 — La cave reçoit le bilan du mois. Hors du tableau `alertes` : Postgres refuse une valeur d'enum neuve dans la transaction qui l'ajoute. */
  bilanDuMois: boolean().notNull().default(true),
  /** E5.5 — La couleur principale de la cave (« #8a1c2c ») : module de réservation et page hébergée. */
  couleur: text().notNull().default("#8a1c2c"),
  /** E5.5 — Le logo, déposé comme les photos (Vercel Blob). Vide : l'initiale de la cave. */
  logoUrl: text(),
  /** E5.8 — Protection contre les robots : délai minimal et maximal entre l'affichage du formulaire et l'envoi. */
  moduleDelaiMinSecondes: integer().notNull().default(3),
  moduleDelaiMaxMinutes: integer().notNull().default(120),
  /** E5.8 — Pas plus de tant de réservations en ligne par visiteur (e-mail) et par adresse IP, sur la fenêtre. */
  moduleMaxParVisiteur: integer().notNull().default(3),
  moduleMaxParAdresse: integer().notNull().default(20),
  moduleFenetreMinutes: integer().notNull().default(60),
  /**
   * Section 12 — L'âge minimum annoncé sur le module. 18 ans par défaut (choix de Sam, 3.12.2026, D-074) ;
   * jamais sous l'âge légal du vin en Suisse, 16 ans (LDAl art. 14 al. 1).
   */
  ageMinimum: integer().notNull().default(18),
  /** Cave fictive de démonstration : son code de connexion s'affiche à l'écran (aucune vraie donnée). */
  demonstration: boolean().notNull().default(false),
  /** Section 11 — La cave peut couper l'assistant ; les réservations continuent sans lui. */
  assistantActif: boolean().notNull().default(true),
  /** Section 11 — « Automatique simple » : rien par défaut, la cave l'active. */
  assistantAutomatique: boolean().notNull().default(false),
  /** E7.4 — Le lien où les visiteurs laissent un avis (Google). Vide : pas d'invitation. */
  lienAvisGoogle: text().notNull().default(""),
  /** E8.6 — Le compte Stripe de la cave (« acct_… »), relié à EnCave. Vide : paiements simulés (mode essai, D-079). */
  paiementCompte: text(),
  // Les comptes déjà reliés avant le pilote sont des comptes de test (D-083).
  paiementCompteReel: boolean().notNull().default(false),
  /** E8.6 — Stripe accepte les paiements sur ce compte (inscription terminée, « charges_enabled »). Tenu à jour par l'avis de Stripe. */
  paiementPret: boolean().notNull().default(false),
  /** E8.2 — TWINT est actif sur ce compte (validé cave par cave par Stripe). Sinon : carte seulement. */
  paiementTwint: boolean().notNull().default(false),
  /** E6.1 — Le WhatsApp de la cave relié à EnCave (D-113) : l'identifiant Meta du numéro. Vide : pas relié. */
  whatsappNumeroId: text().unique(),
  /** E6.1 — Le numéro tel que Meta l'affiche (« +41 79 123 45 67 ») et le compte WhatsApp Business (WABA). */
  whatsappNumero: text(),
  whatsappCompte: text(),
  /** `fermee` : compte fermé et vidé (`src/db/fermeture.ts`) ; la ligne reste parce que son journal pointe sur elle. */
  validation: text({ enum: ["en_attente", "validee", "refusee", "fermee"] }).notNull().default("validee"),
  /** D-099 — Comment la cave est arrivée : ouverte à la main, ou inscrite seule. Seules les caves inscrites ont le premier jour guidé. */
  origine: origineCave().notNull().default("manuelle"),
  /** D-099 — La fiche du registre que la cave a reprise : une fiche ne s'ouvre qu'une fois. */
  registreSlug: text().unique().references(() => registreCaves.slug, { onDelete: "restrict" }),
  /** TWINT (Stripe) — Les mentions légales de la page de réservation : nom légal (raison individuelle : prénom et nom) et forme juridique. */
  raisonSociale: text().notNull().default(""),
  /** Une valeur de `FORMES_JURIDIQUES` (domaine/caves/mentions.ts) ; vide : pas encore dite. */
  formeJuridique: text().notNull().default(""),
  /** Les conditions propres à la cave, ajoutées sous les conditions de réservation d'EnCave. En français. */
  conditionsParticulieres: text().notNull().default(""),
  /** D-099 — Le site web de la cave (« https://… »), saisi à l'ouverture. */
  siteWeb: text(),
  /** D-099 — Les jours où la cave reçoit (1 = lundi … 7 = dimanche), choisis au premier pas. */
  joursOuverture: smallint().array(),
  /** D-099 — Les entrées de la liste « Pour aller plus loin » que la cave a ouvertes (module, messages). */
  pasOuverts: text().array().notNull().default(sql`'{}'::text[]`),
  /** D-099 — La cave a masqué la liste « Pour aller plus loin ». */
  listeMasqueeLe: timestamp({ withTimezone: true }),
  /** D-099 — Le premier « Copier le lien » : la mesure du premier résultat. */
  lienCopieLe: timestamp({ withTimezone: true }),
  /** D-116 — La page de la cave (`/r/<slug>`) : son histoire, par langue (`{ fr, de, en }`), relue par la cave. */
  histoire: jsonb().$type<Partial<Record<"fr" | "de" | "en", string>>>().notNull().default(sql`'{}'::jsonb`),
  /** D-116 — Les cépages de la cave (noms propres, jamais traduits). */
  cepages: text().array().notNull().default(sql`'{}'::text[]`),
  /** D-116 — Accès : la gare la plus proche, à combien de minutes à pied ; places de parking (0 : aucune, vide : pas dit) ; car de groupe possible. */
  gare: text().notNull().default(""),
  gareMinutes: integer(),
  parkingPlaces: integer(),
  accueilCars: boolean().notNull().default(false),
  /** D-116 — Les autres pages de la cave (Instagram, Facebook…), en plus du site : `sameAs` de schema.org. */
  liens: text().array().notNull().default(sql`'{}'::text[]`),
  /** D-116 — Les photos de la cave (carnotzet, vignes), Vercel Blob, dans l'ordre montré. */
  photos: text().array().notNull().default(sql`'{}'::text[]`),
  creeeLe: horodatage(),
}, (t) => [check("caves_couleur", sql`${t.couleur} ~ '^#[0-9a-fA-F]{6}$'`), check("caves_age_minimum", sql`${t.ageMinimum} between 16 and 99`)]);

/**
 * L'étiquette de la base : « production » ou « dev », posée et contrôlée par `migrer.ts` à chaque build.
 * Une seule ligne possible. Le rôle applicatif des caves n'y a aucun accès.
 */
export const environnement = pgTable(
  "environnement",
  {
    uniqueLigne: boolean().primaryKey().default(true),
    nom: text({ enum: ENVIRONNEMENTS }).notNull(),
  },
  (t) => [check("environnement_une_ligne", sql`${t.uniqueLigne}`), check("environnement_nom", sql`${t.nom} in ('production', 'dev')`)],
);

/** D-099 — Les caves du Valais connues (caves/registre.csv, importé au build). Lecture seule, sans cloisonnement : ce sont des données publiques. */
export const registreCaves = pgTable(
  "registre_caves",
  {
    slug: text().primaryKey(),
    nom: text().notNull(),
    commune: text().notNull(),
    site: text(),
    langues: langue().array().notNull().default(sql`'{}'::langue[]`),
    /** Nom et commune sans accents ni majuscules : ce que la recherche lit. */
    recherche: text().notNull(),
    importeLe: horodatage(),
  },
);

/** D-099 — Les trois offres de départ proposées au premier pas (« 5 vins », visite, apéro). Lecture seule. */
export const modelesOffre = pgTable("modeles_offre", {
  position: smallint().primaryKey(),
  type: typeOffre().notNull(),
  modeDisponibilite: modeDisponibilite().notNull(),
  titre: text().notNull(),
  prixCentimes: integer().notNull(),
  dureeMinutes: integer().notNull(),
  places: integer().notNull(),
  /** 1 = lundi … 7 = dimanche. */
  joursProposes: smallint().array().notNull().default(sql`'{}'::smallint[]`),
  /** « 10:00 », heure suisse. */
  heuresProposees: text().array().notNull().default(sql`'{}'::text[]`),
  actif: boolean().notNull().default(true),
});

/** D-099 — Les demandes de code et les caves ouvertes depuis une adresse IP, par empreinte (jamais l'adresse en clair). Sans cave, jamais lisible par `encave_app`. */
export const limitesAcces = pgTable(
  "limites_acces",
  {
    id: uuid().primaryKey().defaultRandom(),
    type: text().notNull(),
    empreinte: text().notNull(),
    le: horodatage(),
  },
  (t) => [index("limites_acces_idx").on(t.type, t.empreinte, t.le)],
);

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
    /** E8.1 — Sans paiement, sur place, acompte ou complet en ligne. Sur place par défaut (D-066). */
    modePaiement: modePaiement().notNull().default("sur_place"),
    /** E8.1 — La part payée en ligne quand le mode est « acompte ». */
    acomptePourcent: integer(),
    lieu: text().notNull().default(""),
    infosPratiques: text().notNull().default(""),
    /** E1.8 — Ce que la cave a dicté, quand l'offre vient d'un message vocal (transcription). */
    dictee: text(),
    /** E2.1 à E2.3 — Créneaux réguliers, dates précises ou sur demande. */
    modeDisponibilite: modeDisponibilite().notNull(),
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
    /** Le lieu de rendez-vous dans cette langue ; vide : celui de l'offre (E4.1, aucun texte français au visiteur). */
    lieu: text().notNull().default(""),
    /** Les noms des options dans cette langue, dans l'ordre des options (retour des testeurs, D-091). Vide : les noms français. */
    options: text().array().notNull().default(sql`'{}'::text[]`),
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
    /** La personne connectée qui a agi (posée par `avecCave`) ; vide pour le visiteur ou une tâche automatique. */
    auteur: text().default(sql`nullif(current_setting('app.auteur', true), '')`),
    details: jsonb().notNull().default(sql`'{}'::jsonb`),
    le: horodatage(),
  },
  (t) => [index("journal_objet_idx").on(t.caveId, t.objet, t.objetId)],
);

/* ---------- E2 — Calendrier et disponibilités ---------- */

const heureLocale = () => text().notNull();
const dateLocale = () => date({ mode: "string" }).notNull();

/** E2.1 — Horaires réguliers : un jour de la semaine (1 = lundi … 7 = dimanche) et une heure suisse. */
export const offreHoraires = pgTable(
  "offre_horaires",
  {
    id: uuid().primaryKey().defaultRandom(),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    jour: smallint().notNull(),
    heure: heureLocale(),
  },
  (t) => [
    unique("offre_horaires_unique").on(t.offreId, t.jour, t.heure),
    check("offre_horaires_jour", sql`${t.jour} between 1 and 7`),
    check("offre_horaires_heure", sql`${t.heure} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
);

/** E2.2 — Dates ponctuelles (événements). */
export const offreDates = pgTable(
  "offre_dates",
  {
    id: uuid().primaryKey().defaultRandom(),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    date: dateLocale(),
    heure: heureLocale(),
  },
  (t) => [
    unique("offre_dates_unique").on(t.offreId, t.date, t.heure),
    check("offre_dates_heure", sql`${t.heure} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
);

/** E2.4 — Fermetures de la cave (toutes les offres), bornes incluses. */
export const fermetures = pgTable(
  "fermetures",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    du: dateLocale(),
    au: dateLocale(),
    motif: text().notNull(),
  },
  (t) => [index("fermetures_cave_idx").on(t.caveId), check("fermetures_plage", sql`${t.au} >= ${t.du}`)],
);

/** E2.7 — Un créneau bloqué à la main. */
export const creneauxBloques = pgTable(
  "creneaux_bloques",
  {
    id: uuid().primaryKey().defaultRandom(),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    date: dateLocale(),
    heure: heureLocale(),
    motif: text().notNull(),
    /** La personne connectée qui a bloqué (posée par `avecCave`). */
    par: text().default(sql`nullif(current_setting('app.auteur', true), '')`),
    bloqueLe: horodatage(),
  },
  (t) => [unique("creneaux_bloques_unique").on(t.offreId, t.date, t.heure)],
);

/** Règle E2 : deux offres qui ne peuvent pas avoir lieu en même temps. Une paire, rangée dans un seul ordre. */
export const offresIncompatibles = pgTable(
  "offres_incompatibles",
  {
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    offreA: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
    offreB: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.offreA, t.offreB] }), check("offres_incompatibles_ordre", sql`${t.offreA} < ${t.offreB}`)],
);

/* ---------- E3 — Réservations ---------- */

/** E3.5 — Un visiteur, propre à la cave : aucune autre cave ne le voit. */
export const visiteurs = pgTable(
  "visiteurs",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    nom: text().notNull(),
    email: text(),
    telephone: text(),
    langue: langue().notNull(),
    /** E7.4 — La dernière invitation à laisser un avis : une fois par an au plus. */
    avisInviteLe: timestamp({ withTimezone: true }),
    creeLe: horodatage(),
  },
  (t) => [index("visiteurs_cave_idx").on(t.caveId), index("visiteurs_email_idx").on(t.caveId, t.email), index("visiteurs_telephone_idx").on(t.caveId, t.telephone)],
);

/**
 * Le dernier numéro de réservation donné par chaque cave. À part, jamais dans `caves` : une ligne de `caves` se lit
 * de partout, et une cave verrait le volume d'une autre.
 */
export const numerosReservation = pgTable("numeros_reservation", {
  caveId: uuid()
    .primaryKey()
    .references(() => caves.id, { onDelete: "restrict" }),
  dernier: integer().notNull().default(PREMIER_NUMERO_RESERVATION),
});

/** L'ancien compteur, commun à toutes les caves : gardé pour qu'un retour à l'ancien schéma reste possible. */
export const numeroReservation = pgSequence("reservations_numero_seq", { startWith: 1001 });

/** E3.4 — Une réservation, quel que soit son canal. */
export const reservations = pgTable(
  "reservations",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** « N° 1001 », propre à la cave : toujours posé par le déclencheur `numeroter_reservation` (migration 0031), qui ignore toute autre valeur. */
    numero: integer()
      .notNull()
      .default(sql`nextval('reservations_numero_seq')`),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    offreId: uuid()
      .notNull()
      .references(() => offres.id, { onDelete: "restrict" }),
    visiteurId: uuid()
      .notNull()
      .references(() => visiteurs.id, { onDelete: "restrict" }),
    date: dateLocale(),
    heure: heureLocale(),
    adultes: integer().notNull(),
    enfants: integer().notNull().default(0),
    langue: langue().notNull(),
    canal: canal().notNull(),
    statut: statutReservation().notNull(),
    remarques: text().notNull().default(""),
    annulationGratuiteHeures: integer().notNull(),
    cleSoumission: uuid(),
    empreinteSoumission: text(),
    /** Résultat initial du formulaire public, même après paiement ou confirmation. */
    issueSoumission: text().$type<import("@/domaine/module/regles").IssueEnLigne["type"]>(),
    /** Options choisies, copiées (nom, prix, quantité). */
    options: jsonb().notNull().default(sql`'[]'::jsonb`),
    /** Vide tant qu'une demande sur devis n'est pas chiffrée. */
    montantCentimes: integer(),
    /** E3.8 — Prix par personne proposé par la cave. */
    prixDevisCentimes: integer(),
    devis: etatDevis(),
    /** La cave a dépassé la capacité ou passé outre un blocage (règle E3). */
    forcee: boolean().notNull().default(false),
    motifAnnulation: text(),
    /** E7.3 — Ce qu'ils ont aimé, ce qu'ils ont acheté. Jamais envoyé au visiteur. */
    noteApres: text().notNull().default(""),
    /** Une demande tient ses places ; passé ce moment, la cave est relancée (jamais d'annulation seule). */
    tenueJusquAu: timestamp({ withTimezone: true }),
    /** E4.3 — Le jeton du lien personnel du visiteur (64 caractères au hasard). */
    jeton: text()
      .notNull()
      .unique()
      .default(sql`replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')`),
    /** E4.7 — Première ouverture de la fiche par une personne de la cave. Égale à `creeeLe` pour les lignes d'avant la migration 0027. */
    vueLe: timestamp({ withTimezone: true }),
    creeeLe: horodatage(),
    modifieeLe: horodatage(),
  },
  (t) => [
    unique("reservations_cave_numero_unique").on(t.caveId, t.numero),
    uniqueIndex("reservations_soumission_idx").on(t.caveId, t.cleSoumission),
    index("reservations_empreinte_idx").on(t.caveId, t.empreinteSoumission),
    index("reservations_creneau_idx").on(t.caveId, t.offreId, t.date, t.heure),
    index("reservations_date_idx").on(t.caveId, t.date),
    index("reservations_visiteur_idx").on(t.visiteurId),
    check("reservations_heure", sql`${t.heure} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
    check("reservations_personnes", sql`${t.adultes} >= 1 and ${t.enfants} >= 0`),
  ],
);

/** Les messages au visiteur préparés par une réservation. E4 les envoie ; d'ici là, aucun ne part. */
export const messagesVisiteur = pgTable(
  "messages_visiteur",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    reservationId: uuid()
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    type: typeMessage().notNull(),
    langue: langue().notNull(),
    details: jsonb().notNull().default(sql`'{}'::jsonb`),
    /** E4 — Où en est l'envoi (garde-fou D-064 : en mode essai, « simule », rien ne part). */
    etat: etatEnvoi().notNull().default("a_envoyer"),
    destinataire: text(),
    sujet: text(),
    erreur: text(),
    tentatives: integer().notNull().default(0),
    tenteLe: timestamp({ withTimezone: true }),
    creeLe: horodatage(),
    envoyeLe: timestamp({ withTimezone: true }),
  },
  (t) => [index("messages_visiteur_reservation_idx").on(t.reservationId), index("messages_visiteur_etat_idx").on(t.caveId, t.etat)],
);

/**
 * E2.4 — Un visiteur prévenu d'une fermeture, par e-mail ou par téléphone, pour la date où sa visite était prévue.
 * Une seule ligne par fermeture et par réservation : c'est elle qui empêche un double envoi.
 */
export const fermeturesPrevenus = pgTable(
  "fermetures_prevenus",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    fermetureId: uuid()
      .notNull()
      .references(() => fermetures.id, { onDelete: "cascade" }),
    reservationId: uuid()
      .notNull()
      .references(() => reservations.id, { onDelete: "cascade" }),
    /** Réservation déplacée ensuite : la date ne correspond plus, le visiteur est de nouveau à prévenir. */
    date: dateLocale(),
    moyen: text({ enum: MOYENS_PREVENIR }).notNull(),
    /** L'e-mail ; vide au téléphone. */
    messageId: uuid().references(() => messagesVisiteur.id, { onDelete: "cascade" }),
    le: horodatage(),
  },
  (t) => [
    unique("fermetures_prevenus_unique").on(t.fermetureId, t.reservationId),
    index("fermetures_prevenus_reservation_idx").on(t.reservationId),
    check("fermetures_prevenus_moyen", sql`${t.moyen} in ('email', 'telephone')`),
  ],
);

/* ---------- E4 — Notifications ---------- */

/** E4.4, E4.5 et E4.8 — Ce que la cave reçoit : alertes, résumé du soir et bilan du mois. */
export const messagesCave = pgTable(
  "messages_cave",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    type: typeAlerte().notNull(),
    /** La réservation de l'alerte ; vide pour le résumé et le bilan. */
    reservationId: uuid().references(() => reservations.id, { onDelete: "cascade" }),
    /** Le jour résumé (E4.5), ou le premier jour du mois du bilan (E4.8) : un seul message de chaque par cave et par jour. */
    jour: date({ mode: "string" }),
    details: jsonb().notNull().default(sql`'{}'::jsonb`),
    /** E4 — Où en est l'envoi (garde-fou D-064 : en mode essai, « simule », rien ne part). */
    etat: etatEnvoi().notNull().default("a_envoyer"),
    destinataire: text(),
    sujet: text(),
    erreur: text(),
    tentatives: integer().notNull().default(0),
    tenteLe: timestamp({ withTimezone: true }),
    creeLe: horodatage(),
    envoyeLe: timestamp({ withTimezone: true }),
  },
  (t) => [index("messages_cave_etat_idx").on(t.caveId, t.etat), unique("messages_cave_resume_jour").on(t.caveId, t.type, t.jour)],
);

/** E4.6 — Le modèle d'un message réécrit par la cave, pour un type et une langue. Sans ligne : le modèle de départ. */
export const modelesMessages = pgTable(
  "modeles_messages",
  {
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    type: typeMessage().notNull(),
    langue: langue().notNull(),
    sujet: text().notNull(),
    texte: text().notNull(),
    modifieLe: horodatage(),
  },
  (t) => [primaryKey({ columns: [t.caveId, t.type, t.langue] })],
);

/* ---------- E5 — Module pour le site ---------- */

/** E5.8 — Une réservation tentée en ligne : on compte par empreinte (e-mail ou adresse IP), jamais en clair. Gardée le temps de la fenêtre. */
export const tentativesEnLigne = pgTable(
  "tentatives_en_ligne",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    cle: text().notNull(),
    le: horodatage(),
  },
  (t) => [index("tentatives_en_ligne_cle_idx").on(t.caveId, t.cle, t.le)],
);

/** E5.7 et section 12 — L'accord pour recevoir des nouvelles : séparé de la réservation, daté et conservé. Ajout seulement. */
export const accordsNouvelles = pgTable(
  "accords_nouvelles",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    visiteurId: uuid()
      .notNull()
      .references(() => visiteurs.id, { onDelete: "cascade" }),
    reservationId: uuid().references(() => reservations.id, { onDelete: "set null" }),
    canal: canal().notNull(),
    /** Le texte exact de la case cochée, dans la langue du visiteur. */
    texte: text().notNull(),
    langue: langue().notNull(),
    donneLe: horodatage(),
  },
  (t) => [index("accords_nouvelles_visiteur_idx").on(t.caveId, t.visiteurId)],
);

/* ---------- Connexion des caves ---------- */

/** Une personne de la cave (référence, section 9 : Utilisateur) et son rôle. Une adresse peut servir plusieurs caves. */
export const membres = pgTable(
  "membres",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    /** En minuscules (`normaliserEmail`). */
    email: text().notNull(),
    nom: text().notNull(),
    role: roleMembre().notNull(),
    ajouteLe: horodatage(),
    /** D-099 — Quand la personne a accepté les conditions à l'ouverture de sa cave, et quelle version (`src/lib/conditions.ts`). */
    conditionsAccepteesLe: timestamp({ withTimezone: true }),
    conditionsVersion: text(),
  },
  (t) => [unique("membres_cave_email").on(t.caveId, t.email), index("membres_email_idx").on(t.email)],
);

/**
 * Une personne retirée de l'équipe d'une cave (Réglages, Équipe). Sert à lui dire clairement, après son code,
 * pourquoi elle n'a plus accès (2.6). Lue seulement avec la connexion propriétaire, jamais par une cave.
 */
export const retraitsEquipe = pgTable(
  "retraits_equipe",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    /** En minuscules (`normaliserEmail`). */
    email: text().notNull(),
    retireLe: horodatage(),
  },
  (t) => [index("retraits_equipe_email_idx").on(t.email, t.retireLe)],
);

/** Un code de connexion envoyé par e-mail. On garde son empreinte, jamais le code. */
export const codesConnexion = pgTable(
  "codes_connexion",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull(),
    empreinte: text().notNull(),
    essais: integer().notNull().default(0),
    expireLe: timestamp({ withTimezone: true }).notNull(),
    utiliseLe: timestamp({ withTimezone: true }),
    creeLe: horodatage(),
  },
  (t) => [index("codes_connexion_email_idx").on(t.email, t.creeLe)],
);

/** Une session ouverte sur un appareil : le cookie porte le jeton, la base son empreinte. */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid().primaryKey().defaultRandom(),
    empreinte: text().notNull().unique(),
    email: text().notNull(),
    expireLe: timestamp({ withTimezone: true }).notNull(),
    vueLe: horodatage(),
    creeeLe: horodatage(),
  },
);

/* ---------- E6 — Assistant e-mail et WhatsApp ---------- */

/** Une demande reçue par e-mail ou WhatsApp (référence, section 9 : Demande). Les messages sans rapport ne sont pas gardés. */
export const demandes = pgTable(
  "demandes",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    canal: canalDemande().notNull(),
    /** Le nom affiché et l'adresse (e-mail ou numéro) de l'expéditeur. */
    expediteurNom: text().notNull().default(""),
    expediteurContact: text().notNull(),
    sujet: text().notNull().default(""),
    texte: text().notNull(),
    recueLe: horodatage(),
    etat: etatDemande().notNull(),
    categorie: categorieDemande(),
    langue: langue().notNull(),
    /** Ce que l'assistant a compris (E6.3), tel quel. Vide si l'assistant était coupé ou a échoué. */
    analyse: jsonb(),
    /** Pourquoi la cave doit s'en occuper (« La date manque. »). */
    raison: text(),
    offreId: uuid().references(() => offres.id, { onDelete: "set null" }),
    date: date({ mode: "string" }),
    heure: text(),
    adultes: integer(),
    enfants: integer(),
    /** Les créneaux vérifiés proposés au visiteur [{ date, heure, restantes }]. */
    creneaux: jsonb().notNull().default(sql`'[]'::jsonb`),
    /** Le total écrit dans la réponse de l'assistant, avec ces créneaux. Vide : la cave a écrit elle-même, ou une demande d'avant cette colonne. */
    montantAnnonceCentimes: integer(),
    /** La réponse préparée, dans la langue du visiteur, et sa version française pour la cave. */
    reponseSujet: text(),
    reponse: text(),
    reponseFr: text(),
    /** E6.5 — Qui a validé l'envoi : une personne de la cave ou « automatique » (section 11). */
    valideePar: text(),
    reponduLe: timestamp({ withTimezone: true }),
    /** L'envoi de la réponse, derrière le garde-fou D-064. */
    envoi: etatEnvoi(),
    erreurEnvoi: text(),
    visiteurId: uuid().references(() => visiteurs.id, { onDelete: "set null" }),
    reservationId: uuid().references(() => reservations.id, { onDelete: "set null" }),
    /** E6.1 — L'identifiant du message chez Meta (« wamid… ») : Meta renvoie parfois le même avis, il ne compte qu'une fois. */
    idExterne: text(),
    modifieeLe: horodatage(),
  },
  (t) => [
    index("demandes_cave_idx").on(t.caveId, t.etat, t.recueLe),
    index("demandes_contact_idx").on(t.caveId, t.expediteurContact),
    uniqueIndex("demandes_externe_idx").on(t.caveId, t.idExterne),
  ],
);

/** E6.1 — Le jeton d'accès au WhatsApp de la cave (D-113), chiffré (`WHATSAPP_CLE`). À part : jamais lu avec la cave. */
export const whatsappJetons = pgTable("whatsapp_jetons", {
  caveId: uuid()
    .primaryKey()
    .references(() => caves.id, { onDelete: "cascade" }),
  jeton: text().notNull(),
  creeLe: horodatage(),
});

/**
 * E2.6 — Le secret de l'adresse du flux iCal des réservations (Google, Outlook « par URL »). Régénérable.
 * À part, comme `whatsapp_jetons` : jamais lu avec la cave. L'ancienne colonne de `caves` est partie (migration 0026).
 */
export const fluxJetons = pgTable("flux_jetons", {
  caveId: uuid()
    .primaryKey()
    .references(() => caves.id, { onDelete: "cascade" }),
  jeton: text()
    .notNull()
    .default(sql`replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')`),
  creeLe: horodatage(),
});

/** E6 et section 12 — Les messages sans rapport : seulement comptés, par semaine, jamais gardés. */
export const demandesIgnorees = pgTable(
  "demandes_ignorees",
  {
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    /** Le lundi de la semaine. */
    semaine: date({ mode: "string" }).notNull(),
    nombre: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.caveId, t.semaine] })],
);

/**
 * E8 — Les mouvements d'argent d'une réservation : encaissements et remboursements.
 * EnCave ne détient jamais l'argent : ce sont les traces de ce que le prestataire a fait sur le compte de la cave.
 */
export const paiements = pgTable(
  "paiements",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    reservationId: uuid()
      .notNull()
      .references(() => reservations.id, { onDelete: "restrict" }),
    sens: sensPaiement().notNull(),
    etat: etatPaiement().notNull(),
    montantCentimes: integer().notNull(),
    moyen: moyenPaiement(),
    fournisseur: fournisseurPaiement().notNull(),
    /** La référence chez le prestataire (session, remboursement). */
    reference: text().notNull().default(""),
    /** Pourquoi : « annulation par la cave », « geste commercial »… */
    motif: text().notNull().default(""),
    /** Un remboursement Stripe : le paiement qu'il rend (`pi_…`), fixé à sa création (audit n° 6). */
    cible: text().notNull().default(""),
    creeLe: horodatage(),
    regleLe: timestamp({ withTimezone: true }),
  },
  (t) => [index("paiements_reservation_idx").on(t.reservationId), index("paiements_cave_regle_idx").on(t.caveId, t.regleLe), check("paiements_montant", sql`${t.montantCentimes} > 0`)],
);

/**
 * E2.6 — Un agenda Outlook ou Google que la cave a relié (un par personne). EnCave le lit par son adresse iCal secrète.
 * L'adresse reste en clair derrière la sécurité au niveau des lignes (comme le jeton des réservations) :
 * jamais dans un journal, jamais envoyée à un composant du navigateur.
 */
export const agendasExternes = pgTable(
  "agendas_externes",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    nom: text().notNull(),
    url: text().notNull(),
    creeLe: horodatage(),
    /** La dernière fois qu'on a essayé de lire (réussie ou non) : la fraîcheur se juge là-dessus. */
    derniereTentative: timestamp({ withTimezone: true }),
    derniereLectureOk: timestamp({ withTimezone: true }),
    derniereErreur: erreurAgenda(),
    nbEvenements: integer().notNull().default(0),
    /** La lecture a dépassé le plafond d'événements : le surplus est ignoré. */
    tronque: boolean().notNull().default(false),
    /** Une seule lecture à la fois : tant que ce moment n'est pas passé, personne d'autre ne lit cet agenda. */
    verrouJusqua: timestamp({ withTimezone: true }),
  },
  (t) => [
    unique("agendas_externes_url_unique").on(t.caveId, t.url),
    check("agendas_externes_nom", sql`char_length(${t.nom}) between 1 and 80`),
    check("agendas_externes_url", sql`char_length(${t.url}) <= 2048`),
  ],
);

/** E2.6 — Les rendez-vous lus dans un agenda relié, développés (répétitions) dans la fenêtre de lecture. */
export const evenementsExternes = pgTable(
  "evenements_externes",
  {
    id: uuid().primaryKey().defaultRandom(),
    caveId: uuid()
      .notNull()
      .references(() => caves.id, { onDelete: "restrict" }),
    agendaId: uuid()
      .notNull()
      .references(() => agendasExternes.id, { onDelete: "cascade" }),
    uid: text().notNull(),
    debut: timestamp({ withTimezone: true }).notNull(),
    fin: timestamp({ withTimezone: true }).notNull(),
    journeeEntiere: boolean().notNull().default(false),
    /** Vide pour un rendez-vous privé. */
    titre: text(),
  },
  (t) => [
    unique("evenements_externes_unique").on(t.agendaId, t.uid, t.debut),
    index("evenements_externes_cave_debut_idx").on(t.caveId, t.debut),
    check("evenements_externes_fin", sql`${t.fin} >= ${t.debut}`),
  ],
);
