/**
 * Référence, sections 9 et 12 : « une cave peut exporter toutes ses données » et « la cave supprime
 * les données d'un visiteur en un geste ». Lancées par le chef de cave : `pnpm cave:exporter` (tout, en JSON) et
 * `pnpm cave:effacer-visiteur`. La fermeture d'une cave est dans `fermeture.ts`. Le propriétaire télécharge lui-même réservations et visiteurs (`export-donnees.ts`). Tout se lit et s’écrit sous le cloisonnement (cave déclarée, rôle applicatif).
 */
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { mkdir, open, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { ETATS_OUVERTS } from "@/domaine/demandes/choix";
import { dateLocale } from "@/domaine/calendrier/heure";
import { MOTIF_CAVE_FERMEE_ANCIEN, MOTIFS_ANNULATION, MOTIFS_REFUS } from "@/domaine/reservations/choix";
import { normaliserContact } from "@/domaine/reservations/regles";
import { avecCave, base, type Base, type Transaction } from "./client";
import { trouverCave } from "./offres";
import * as s from "./schema";

/* ---------- Exporter ---------- */

/** Une table de la cave par fichier. `caves` et `retraits_equipe` sont filtrées à la main (lecture ouverte à tous). */
const TABLES = {
  offres: s.offres,
  offre_textes: s.offreTextes,
  offre_options: s.offreOptions,
  offre_photos: s.offrePhotos,
  offre_horaires: s.offreHoraires,
  offre_dates: s.offreDates,
  fermetures: s.fermetures,
  fermetures_prevenus: s.fermeturesPrevenus,
  creneaux_bloques: s.creneauxBloques,
  offres_incompatibles: s.offresIncompatibles,
  visiteurs: s.visiteurs,
  reservations: s.reservations,
  numeros_reservation: s.numerosReservation,
  accords_nouvelles: s.accordsNouvelles,
  demandes: s.demandes,
  demandes_ignorees: s.demandesIgnorees,
  messages_visiteur: s.messagesVisiteur,
  messages_cave: s.messagesCave,
  modeles_messages: s.modelesMessages,
  paiements: s.paiements,
  membres: s.membres,
  agendas_externes: s.agendasExternes,
  evenements_externes: s.evenementsExternes,
  journal: s.journal,
};

export const TABLES_EXPORTEES: string[] = ["caves", ...Object.keys(TABLES), "retraits_equipe"];
/** Des secrets (jeton WhatsApp, jeton du flux d'agenda) et des empreintes de protection contre les robots : jamais exportés. */
export const TABLES_EXCLUES: string[] = ["whatsapp_jetons", "flux_jetons", "tentatives_en_ligne"];

/** Jetons et identifiants chez les prestataires : retirés partout, y compris dans les détails du journal. */
// La clé de soumission d'un formulaire retrouve la réservation d'origine (D-126) : elle ne sort pas non plus.
const CLES_SECRETES = new Set(["jeton", "cleSoumission", "empreinteSoumission", "compte", "paiementCompte", "whatsappNumeroId", "whatsappCompte"]);

export function sansSecrets(v: unknown): unknown {
  // Un lien personnel de visiteur recopié dans un texte : son jeton (64 caractères) part aussi.
  if (typeof v === "string") return v.replace(/[0-9a-f]{64}/g, "[jeton retiré]");
  if (Array.isArray(v)) return v.map(sansSecrets);
  if (!v || typeof v !== "object" || v instanceof Date) return v;
  return Object.fromEntries(Object.entries(v).filter(([k]) => !CLES_SECRETES.has(k)).map(([k, x]) => [k, sansSecrets(x)]));
}

/** Le dossier d'export : neuf ou vide, et hors de tout dépôt Git (des données de visiteurs n'y vont jamais). */
export function verifierDossier(dossier: string): string {
  const cible = resolve(dossier);
  let existant = cible;
  const reste: string[] = [];
  while (!existsSync(existant) && dirname(existant) !== existant) {
    reste.unshift(basename(existant));
    existant = dirname(existant);
  }
  const reel = join(realpathSync(existant), ...reste);
  for (let d = reel; ; d = dirname(d)) {
    if (existsSync(join(d, ".git"))) throw new Error("Refusé : ce dossier est dans un dépôt Git. Choisis un dossier hors du dépôt.");
    if (dirname(d) === d) break;
  }
  if (existsSync(reel) && readdirSync(reel).length) throw new Error("Refusé : le dossier d'export n'est pas vide.");
  return reel;
}

async function caveOuErreur(slug: string, b?: Base) {
  const cave = await trouverCave(slug, b);
  if (!cave) throw new Error(`Cave inconnue : ${slug}`);
  return cave;
}

/** Revient au compte de connexion dans la même transaction, pour ce que `encave_app` n'a pas le droit de faire. */
export const sortirDuRoleApplicatif = (tx: Transaction) => tx.execute(sql`select set_config('role', 'none', true)`);

/** Déclare la cave et prend le rôle applicatif, dans une transaction ouverte à la main (son isolation se choisit à l'ouverture). */
export const entrerDansLaCave = (tx: Transaction, caveId: string) =>
  tx.execute(sql`select set_config('app.cave_id', ${caveId}, true), set_config('role', 'encave_app', true)`);

type Export = Record<string, Record<string, unknown>[]>;

/** Lit toutes les tables exportées, puis laisse la transaction hors du rôle applicatif. */
export async function lireExport(tx: Transaction, caveId: string): Promise<Export> {
  await entrerDansLaCave(tx, caveId);
  const d: Export = {};
  d.caves = await tx.select().from(s.caves).where(eq(s.caves.id, caveId));
  for (const [nom, table] of Object.entries(TABLES)) d[nom] = await tx.select().from(table);
  // L'adresse iCal d'un agenda relié est un secret : on garde son nom, pas son adresse.
  d.agendas_externes = d.agendas_externes.map((a) => ({ ...a, url: undefined }));
  // Écrite par `encave_app`, jamais lue par lui : lue avec le compte de connexion, filtrée sur la cave.
  await sortirDuRoleApplicatif(tx);
  d.retraits_equipe = await tx.select().from(s.retraitsEquipe).where(eq(s.retraitsEquipe.caveId, caveId));
  return d;
}

/** Écrit un fichier par table. En cas d'échec, retire ceux qu'il a créés, jamais ceux d'un autre export arrivé dans le même dossier. */
export async function ecrireExport(cible: string, slug: string, donnees: Export, maintenant: Date): Promise<Record<string, number>> {
  await mkdir(cible, { recursive: true });
  const lignes: Record<string, number> = {};
  const crees: string[] = [];
  try {
    for (const table of TABLES_EXPORTEES) {
      const contenu = { cave: slug, table, exporteLe: maintenant.toISOString(), lignes: sansSecrets(donnees[table]) };
      const fichier = await open(join(cible, `${table}.json`), "wx", 0o600);
      crees.push(join(cible, `${table}.json`));
      await fichier.writeFile(JSON.stringify(contenu, null, 2)).finally(() => fichier.close());
      lignes[table] = donnees[table].length;
    }
  } catch (e) {
    for (const f of crees) await rm(f, { force: true });
    throw e;
  }
  return lignes;
}

export async function exporterCave(
  slug: string,
  dossier: string,
  { b, maintenant = new Date() }: { b?: Base; maintenant?: Date } = {},
): Promise<{ dossier: string; lignes: Record<string, number> }> {
  const cible = verifierDossier(dossier);
  const cave = await caveOuErreur(slug, b);
  // Un seul instantané pour toutes les tables.
  const donnees = await (b ?? base()).transaction((tx) => lireExport(tx, cave.id), { isolationLevel: "repeatable read", accessMode: "read only" });
  return { dossier: cible, lignes: await ecrireExport(cible, slug, donnees, maintenant) };
}

/* ---------- Effacer un visiteur ---------- */

const EFFACE = "effacé";
/** Un numéro suisse sans le 0 du début compte 9 chiffres : en dessous, il ne désigne personne. */
const CHIFFRES_MIN = 9;

export function contactRecherche(saisi: string): { email: string | null; telephone: string | null } {
  const c = normaliserContact(saisi);
  if (c.email && /^[^\s@]+@[^\s@]+$/.test(c.email)) return c;
  if (c.telephone && c.telephone.replace(/\D/g, "").length >= CHIFFRES_MIN) return c;
  throw new Error("Donne un e-mail ou un numéro de téléphone complet.");
}

type Fiche = { id: string; nom: string; email: string | null; telephone: string | null };

const nomNu = (nom: string) => nom.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
/** La partie avant « @ », sans points ni « +étiquette ». */
const emailProche = (email: string) => email.toLowerCase().split("@")[0].split("+")[0].replaceAll(".", "");
const finDuNumero = (t: string) => t.replace(/\D/g, "").slice(-CHIFFRES_MIN);

/** Les autres fiches qui sont peut-être la même personne. Signalées, jamais effacées d'office. */
export function fichesLiees(toutes: Fiche[], trouvees: Fiche[]): (Fiche & { raisons: string[] })[] {
  const ids = new Set(trouvees.map((f) => f.id));
  return toutes.flatMap((f) => {
    if (ids.has(f.id)) return [];
    const raisons = [
      f.telephone && trouvees.some((t) => t.telephone && finDuNumero(t.telephone) === finDuNumero(f.telephone!)) && "même téléphone",
      trouvees.some((t) => nomNu(t.nom) === nomNu(f.nom)) && "même nom",
      f.email && trouvees.some((t) => t.email && emailProche(t.email) === emailProche(f.email!)) && "e-mail proche",
    ].filter((x): x is string => !!x);
    return raisons.length ? [{ ...f, raisons }] : [];
  });
}

/** Une visite encore à venir : après l'effacement, son lien personnel ne marche plus. */
export function avertissement(r: { date: string; heure: string; statut: string }, aujourdhui: string): string {
  if (r.date < aujourdhui || !["a_payer", "demandee", "confirmee"].includes(r.statut)) return "";
  return `visite à venir le ${r.date} à ${r.heure} : le visiteur ne pourra plus annuler en ligne`;
}

/** Les motifs choisis dans une liste restent (« Paiement non reçu à temps » est aussi relu par les paiements). */
const MOTIFS_CONNUS = [...MOTIFS_ANNULATION, ...MOTIFS_REFUS, MOTIF_CAVE_FERMEE_ANCIEN, "Paiement non reçu à temps"];

export type Effacement = {
  confirme: boolean;
  visiteurs: Fiche[];
  /** Fiches probablement liées, non comprises dans l'effacement. */
  liees: (Fiche & { raisons: string[] })[];
  reservations: { numero: number; date: string; heure: string; statut: string; avertissement: string }[];
  demandes: number;
  messages: number;
  alertes: number;
  /** Ses accords pour recevoir des nouvelles : supprimés, il n'y a plus personne à qui écrire. */
  accords: number;
};

/** Le texte libre qu'une cave ou EnCave a pu écrire à propos du visiteur, dans un détail de message ou du journal. */
const sansTexteLibre = (colonne: typeof s.messagesVisiteur.details | typeof s.messagesCave.details) => sql`${colonne} - 'mot' - 'motif'`;

export async function effacerVisiteur(
  slug: string,
  contact: string,
  { confirmer = false, inclure = [], b, maintenant = new Date() }: { confirmer?: boolean; inclure?: string[]; b?: Base; maintenant?: Date } = {},
): Promise<Effacement> {
  const demande = contactRecherche(contact);
  const cave = await caveOuErreur(slug, b);
  return avecCave(
    cave.id,
    async (tx) => {
      const fiches = await tx
        .select({ id: s.visiteurs.id, nom: s.visiteurs.nom, email: s.visiteurs.email, telephone: s.visiteurs.telephone })
        .from(s.visiteurs);
      const exactes = fiches.filter((f) => (demande.email ? f.email?.toLowerCase() === demande.email : f.telephone === demande.telephone));
      const signalees = fichesLiees(fiches, exactes);
      const choisies = signalees.filter((f) => inclure.includes(f.id));
      if (choisies.length !== new Set(inclure).size) throw new Error("Une fiche à inclure n'est pas signalée comme liée à ce contact.");
      const trouves: Fiche[] = [...exactes, ...choisies.map(({ id, nom, email, telephone }) => ({ id, nom, email, telephone }))];
      const ids = trouves.map((v) => v.id);
      const resas = ids.length ? await tx.select().from(s.reservations).where(inArray(s.reservations.visiteurId, ids)) : [];
      const resaIds = resas.map((r) => r.id);

      // Ses autres coordonnées connues retrouvent aussi ses demandes (un message collé a un numéro écrit librement).
      const coordonnees = new Set(
        [demande, ...trouves].flatMap((c) => [c.email?.toLowerCase(), c.telephone]).filter((x): x is string => !!x),
      );
      const toutes = await tx
        .select({ id: s.demandes.id, contact: s.demandes.expediteurContact, visiteurId: s.demandes.visiteurId, reservationId: s.demandes.reservationId })
        .from(s.demandes);
      const siennes = toutes.filter((d) => {
        const c = normaliserContact(d.contact);
        return (
          (c.email && coordonnees.has(c.email)) ||
          (c.telephone && coordonnees.has(c.telephone)) ||
          (d.visiteurId && ids.includes(d.visiteurId)) ||
          (d.reservationId && resaIds.includes(d.reservationId))
        );
      });
      const messages = resaIds.length ? await tx.select({ id: s.messagesVisiteur.id }).from(s.messagesVisiteur).where(inArray(s.messagesVisiteur.reservationId, resaIds)) : [];
      const alertes = resaIds.length ? await tx.select({ id: s.messagesCave.id }).from(s.messagesCave).where(inArray(s.messagesCave.reservationId, resaIds)) : [];

      const accords = ids.length ? await tx.$count(s.accordsNouvelles, inArray(s.accordsNouvelles.visiteurId, ids)) : 0;

      const aujourdhui = dateLocale(maintenant);
      const rapport: Effacement = {
        confirme: confirmer,
        visiteurs: trouves,
        liees: signalees.filter((f) => !inclure.includes(f.id)),
        reservations: resas.map((r) => ({ numero: r.numero, date: r.date, heure: r.heure, statut: r.statut, avertissement: avertissement(r, aujourdhui) })),
        demandes: siennes.length,
        messages: messages.length,
        alertes: alertes.length,
        accords,
      };
      if (!confirmer || (!ids.length && !siennes.length)) return rapport;

      if (ids.length) {
        await tx.update(s.visiteurs).set({ nom: "Visiteur effacé", email: null, telephone: null, avisInviteLe: null }).where(inArray(s.visiteurs.id, ids));
      }
      // Numéro, date, montant et statut restent (comptabilité). Le lien personnel change : l'ancien ne montre plus rien.
      // Le motif d'un remboursement est un texte libre (200 caractères) : remplacé, le reste du mouvement ne bouge pas.
      if (resaIds.length) {
        await tx
          .update(s.reservations)
          .set({
            remarques: "",
            noteApres: "",
            motifAnnulation: sql`case when ${s.reservations.motifAnnulation} is null or ${inArray(s.reservations.motifAnnulation, MOTIFS_CONNUS)} then ${s.reservations.motifAnnulation} else ${EFFACE} end`,
            // Un jeton neuf par ligne, comme à la création (schéma).
            jeton: sql`replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')`,
            // La clé du formulaire d'origine ne doit plus retrouver cette réservation (D-126).
            cleSoumission: null,
            empreinteSoumission: null,
            modifieeLe: maintenant,
          })
          .where(inArray(s.reservations.id, resaIds));
        await tx
          .update(s.paiements)
          .set({ motif: EFFACE })
          .where(and(inArray(s.paiements.reservationId, resaIds), ne(s.paiements.motif, "")));
      }
      if (resaIds.length) {
        await tx
          .update(s.messagesVisiteur)
          .set({
            destinataire: null,
            sujet: null,
            erreur: null,
            details: sansTexteLibre(s.messagesVisiteur.details),
            // Rien ne part plus à quelqu'un d'effacé.
            etat: sql`case when ${s.messagesVisiteur.etat} in ('a_envoyer', 'en_cours', 'echec') then 'bloque'::etat_envoi else ${s.messagesVisiteur.etat} end`,
          })
          .where(inArray(s.messagesVisiteur.reservationId, resaIds));
        await tx
          .update(s.messagesCave)
          .set({ sujet: null, erreur: null, details: sansTexteLibre(s.messagesCave.details) })
          .where(inArray(s.messagesCave.reservationId, resaIds));
      }
      if (siennes.length) {
        await tx
          .update(s.demandes)
          .set({
            expediteurNom: "",
            expediteurContact: EFFACE,
            sujet: "",
            texte: `[${EFFACE}]`,
            analyse: null,
            raison: null,
            reponseSujet: null,
            reponse: null,
            reponseFr: null,
            erreurEnvoi: null,
            // L'identifiant Meta d'un message WhatsApp contient le numéro.
            idExterne: null,
            etat: sql`case when ${inArray(s.demandes.etat, [...ETATS_OUVERTS])} then 'classee'::etat_demande else ${s.demandes.etat} end`,
            envoi: sql`case when ${s.demandes.envoi} in ('a_envoyer', 'en_cours', 'echec') then 'bloque'::etat_envoi else ${s.demandes.envoi} end`,
            modifieeLe: maintenant,
          })
          .where(inArray(s.demandes.id, siennes.map((d) => d.id)));
      }

      // La trace ne recopie rien de ce qui est effacé.
      await tx.insert(s.journal).values(
        ids.length
          ? ids.map((id) => ({ caveId: cave.id, objet: "visiteur", objetId: id, action: "visiteur_efface", details: { par: "cave" } }))
          : [{ caveId: cave.id, objet: "cave", objetId: cave.id, action: "visiteur_efface", details: { par: "cave", demandes: siennes.length } }],
      );

      // Le journal et les accords sont en ajout seulement pour `encave_app`. Pour en retirer ce qui touche ce visiteur :
      // le compte de connexion, dans la même transaction, filtré sur la cave et sur ses objets.
      const objets = [...ids, ...resaIds];
      if (objets.length) {
        await sortirDuRoleApplicatif(tx);
        await tx
          .update(s.journal)
          .set({ details: sql`(${s.journal.details} - 'mot') || case when ${s.journal.details} ->> 'motif' is null then '{}'::jsonb else jsonb_build_object('motif', ${EFFACE}::text) end` })
          .where(sql`${s.journal.caveId} = ${cave.id} and ${inArray(s.journal.objetId, objets)}`);
        if (ids.length) await tx.delete(s.accordsNouvelles).where(and(eq(s.accordsNouvelles.caveId, cave.id), inArray(s.accordsNouvelles.visiteurId, ids)));
      }
      return rapport;
    },
    b,
  );
}
