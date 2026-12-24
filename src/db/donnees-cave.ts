/**
 * Référence, sections 9 et 12 : « une cave peut exporter toutes ses données » et « la cave supprime
 * les données d'un visiteur en un geste ». Sans écran pour l'instant : `pnpm cave:exporter` et
 * `pnpm cave:effacer-visiteur`, lancées par le chef de cave. Tout passe par `avecCave` (cloisonnement).
 */
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, realpathSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { eq, inArray, sql } from "drizzle-orm";
import { ETATS_OUVERTS } from "@/domaine/demandes/choix";
import { dateLocale } from "@/domaine/calendrier/heure";
import { normaliserContact } from "@/domaine/reservations/regles";
import { avecCave, type Base, type Transaction } from "./client";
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
  creneaux_bloques: s.creneauxBloques,
  offres_incompatibles: s.offresIncompatibles,
  visiteurs: s.visiteurs,
  reservations: s.reservations,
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
/** Un secret (jeton WhatsApp) et des empreintes de protection contre les robots : jamais exportés. */
export const TABLES_EXCLUES: string[] = ["whatsapp_jetons", "tentatives_en_ligne"];

/** Jetons et identifiants chez les prestataires : retirés partout, y compris dans les détails du journal. */
const CLES_SECRETES = new Set(["jeton", "fluxJeton", "compte", "paiementCompte", "whatsappNumeroId", "whatsappCompte"]);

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
const sortirDuRoleApplicatif = (tx: Transaction) => tx.execute(sql`select set_config('role', 'none', true)`);

export async function exporterCave(
  slug: string,
  dossier: string,
  { b, maintenant = new Date() }: { b?: Base; maintenant?: Date } = {},
): Promise<{ dossier: string; lignes: Record<string, number> }> {
  const cible = verifierDossier(dossier);
  const cave = await caveOuErreur(slug, b);
  const donnees = await avecCave(
    cave.id,
    async (tx) => {
      const d: Record<string, Record<string, unknown>[]> = {};
      d.caves = await tx.select().from(s.caves).where(eq(s.caves.id, cave.id));
      for (const [nom, table] of Object.entries(TABLES)) d[nom] = await tx.select().from(table);
      // L'adresse iCal d'un agenda relié est un secret : on garde son nom, pas son adresse.
      d.agendas_externes = d.agendas_externes.map((a) => ({ ...a, url: undefined }));
      // Écrite par `encave_app`, jamais lue par lui : lue avec le compte de connexion, filtrée sur la cave.
      await sortirDuRoleApplicatif(tx);
      d.retraits_equipe = await tx.select().from(s.retraitsEquipe).where(eq(s.retraitsEquipe.caveId, cave.id));
      return d;
    },
    b,
  );
  await mkdir(cible, { recursive: true });
  const lignes: Record<string, number> = {};
  for (const table of TABLES_EXPORTEES) {
    const contenu = { cave: slug, table, exporteLe: maintenant.toISOString(), lignes: sansSecrets(donnees[table]) };
    await writeFile(join(cible, `${table}.json`), JSON.stringify(contenu, null, 2), { flag: "wx", mode: 0o600 });
    lignes[table] = donnees[table].length;
  }
  return { dossier: cible, lignes };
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

export type Effacement = {
  confirme: boolean;
  visiteurs: { id: string; nom: string; email: string | null; telephone: string | null }[];
  reservations: { numero: number; date: string; heure: string; statut: string; aVenir: boolean }[];
  demandes: number;
  messages: number;
  alertes: number;
};

/** Le texte libre qu'une cave ou EnCave a pu écrire à propos du visiteur, dans un détail de message ou du journal. */
const sansTexteLibre = (colonne: typeof s.messagesVisiteur.details | typeof s.messagesCave.details) => sql`${colonne} - 'mot' - 'motif'`;

export async function effacerVisiteur(
  slug: string,
  contact: string,
  { confirmer = false, b, maintenant = new Date() }: { confirmer?: boolean; b?: Base; maintenant?: Date } = {},
): Promise<Effacement> {
  const demande = contactRecherche(contact);
  const cave = await caveOuErreur(slug, b);
  return avecCave(
    cave.id,
    async (tx) => {
      const trouves = await tx
        .select({ id: s.visiteurs.id, nom: s.visiteurs.nom, email: s.visiteurs.email, telephone: s.visiteurs.telephone })
        .from(s.visiteurs)
        .where(demande.email ? sql`lower(${s.visiteurs.email}) = ${demande.email}` : eq(s.visiteurs.telephone, demande.telephone!))
        .for("update");
      const ids = trouves.map((v) => v.id);
      const resas = ids.length ? await tx.select().from(s.reservations).where(inArray(s.reservations.visiteurId, ids)) : [];
      const resaIds = resas.map((r) => r.id);

      // Ses autres coordonnées connues retrouvent aussi ses demandes (un message collé a un numéro écrit librement).
      const coordonnees = new Set(
        [demande, ...trouves].flatMap((c) => [c.email?.toLowerCase(), c.telephone]).filter((x): x is string => !!x),
      );
      const toutes = await tx
        .select({ id: s.demandes.id, contact: s.demandes.expediteurContact, visiteurId: s.demandes.visiteurId, reservationId: s.demandes.reservationId, etat: s.demandes.etat, envoi: s.demandes.envoi })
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

      const aujourdhui = dateLocale(maintenant);
      const rapport: Effacement = {
        confirme: confirmer,
        visiteurs: trouves,
        reservations: resas.map((r) => ({ numero: r.numero, date: r.date, heure: r.heure, statut: r.statut, aVenir: r.date >= aujourdhui && !r.statut.startsWith("annulee") })),
        demandes: siennes.length,
        messages: messages.length,
        alertes: alertes.length,
      };
      if (!confirmer || (!ids.length && !siennes.length)) return rapport;

      if (ids.length) {
        await tx.update(s.visiteurs).set({ nom: "Visiteur effacé", email: null, telephone: null, avisInviteLe: null }).where(inArray(s.visiteurs.id, ids));
      }
      // Numéro, date, montant et statut restent (comptabilité). Le lien personnel change : l'ancien ne montre plus rien.
      for (const r of resas) {
        await tx
          .update(s.reservations)
          .set({ remarques: "", noteApres: "", motifAnnulation: r.motifAnnulation === null ? null : EFFACE, jeton: randomBytes(32).toString("hex"), modifieeLe: maintenant })
          .where(eq(s.reservations.id, r.id));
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
      for (const d of siennes) {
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
            etat: ETATS_OUVERTS.includes(d.etat) ? "classee" : d.etat,
            envoi: d.envoi === "a_envoyer" || d.envoi === "en_cours" || d.envoi === "echec" ? "bloque" : d.envoi,
            modifieeLe: maintenant,
          })
          .where(eq(s.demandes.id, d.id));
      }

      // La trace ne recopie rien de ce qui est effacé.
      await tx.insert(s.journal).values(
        ids.length
          ? ids.map((id) => ({ caveId: cave.id, objet: "visiteur", objetId: id, action: "visiteur_efface", details: { par: "cave" } }))
          : [{ caveId: cave.id, objet: "cave", objetId: cave.id, action: "visiteur_efface", details: { par: "cave", demandes: siennes.length } }],
      );

      // Le journal est en ajout seulement pour `encave_app`. Pour en retirer le texte libre : le compte de
      // connexion, dans la même transaction, filtré sur la cave et sur les objets de ce visiteur.
      const objets = [...ids, ...resaIds];
      if (objets.length) {
        await sortirDuRoleApplicatif(tx);
        await tx
          .update(s.journal)
          .set({ details: sql`(${s.journal.details} - 'mot') || case when ${s.journal.details} ->> 'motif' is null then '{}'::jsonb else jsonb_build_object('motif', ${EFFACE}::text) end` })
          .where(sql`${s.journal.caveId} = ${cave.id} and ${inArray(s.journal.objetId, objets)}`);
      }
      return rapport;
    },
    b,
  );
}
