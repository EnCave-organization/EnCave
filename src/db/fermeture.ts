/**
 * Référence, section 9 : fermer le compte d'une cave. Lancé par le chef de cave (`pnpm cave:fermer`).
 * Une transaction exporte la cave puis efface tout : tout passe, ou rien. Sa ligne dans `caves` et son journal
 * restent, vidés, comme preuve. Les photos partent après la validation.
 * Plan et raisons : `docs/produit/plans/fermeture-compte.md`.
 */
import { rm } from "node:fs/promises";
import { join } from "node:path";
import { and, desc, eq, exists, gt, gte, inArray, isNull, lt, ne, notExists, or, sql, type SQL } from "drizzle-orm";
import { dateLocale } from "@/domaine/calendrier/heure";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { base, type Base, type Transaction } from "./client";
import { ecrireExport, entrerDansLaCave, lireExport, sortirDuRoleApplicatif, TABLES_EXPORTEES, verifierDossier } from "./donnees-cave";
import type { Cave } from "./offres";
import { TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { SESSION_MINUTES } from "./paiements";
import * as s from "./schema";

/** Toutes les tables d'une cave, dans l'ordre des suppressions : ce qui pointe part avant ce qui est pointé. */
export const TABLES_EFFACEES = {
  accords_nouvelles: s.accordsNouvelles,
  retraits_equipe: s.retraitsEquipe,
  paiements: s.paiements,
  fermetures_prevenus: s.fermeturesPrevenus,
  messages_visiteur: s.messagesVisiteur,
  messages_cave: s.messagesCave,
  demandes: s.demandes,
  demandes_ignorees: s.demandesIgnorees,
  reservations: s.reservations,
  numeros_reservation: s.numerosReservation,
  visiteurs: s.visiteurs,
  evenements_externes: s.evenementsExternes,
  agendas_externes: s.agendasExternes,
  offre_textes: s.offreTextes,
  offre_options: s.offreOptions,
  offre_photos: s.offrePhotos,
  offre_horaires: s.offreHoraires,
  offre_dates: s.offreDates,
  creneaux_bloques: s.creneauxBloques,
  offres_incompatibles: s.offresIncompatibles,
  offres: s.offres,
  fermetures: s.fermetures,
  modeles_messages: s.modelesMessages,
  tentatives_en_ligne: s.tentativesEnLigne,
  membres: s.membres,
  whatsapp_jetons: s.whatsappJetons,
  flux_jetons: s.fluxJetons,
};
/** `encave_app` n'a pas le droit d'y supprimer : le compte de connexion le fait, filtré sur la cave. */
const HORS_DU_ROLE = ["accords_nouvelles", "retraits_equipe"];

const parDefaut = sql`default`;
/** La ligne d'une cave fermée. Typée sur toutes les colonnes : une colonne ajoutée à `caves` doit dire ici comment elle se vide. */
const CAVE_VIDE: { [C in Exclude<keyof Cave, "id" | "creeeLe" | "slug">]: Cave[C] | SQL } = {
  ...REGLAGES_DEPART_CAVE,
  nom: "Cave fermée",
  validation: "fermee",
  adresse: "",
  email: null,
  telephone: null,
  signature: parDefaut,
  alertes: parDefaut,
  bilanDuMois: parDefaut,
  couleur: parDefaut,
  logoUrl: null,
  moduleDelaiMinSecondes: parDefaut,
  moduleDelaiMaxMinutes: parDefaut,
  moduleMaxParVisiteur: parDefaut,
  moduleMaxParAdresse: parDefaut,
  moduleFenetreMinutes: parDefaut,
  ageMinimum: parDefaut,
  demonstration: parDefaut,
  assistantActif: parDefaut,
  assistantAutomatique: parDefaut,
  lienAvisGoogle: parDefaut,
  paiementCompte: null,
  paiementCompteReel: parDefaut,
  paiementPret: parDefaut,
  paiementTwint: parDefaut,
  whatsappNumeroId: null,
  whatsappNumero: null,
  whatsappCompte: null,
  origine: parDefaut,
  registreSlug: null,
  raisonSociale: parDefaut,
  formeJuridique: parDefaut,
  conditionsParticulieres: parDefaut,
  siteWeb: null,
  joursOuverture: null,
  pasOuverts: parDefaut,
  listeMasqueeLe: null,
  lienCopieLe: null,
  histoire: parDefaut,
  cepages: parDefaut,
  gare: parDefaut,
  gareMinutes: null,
  parkingPlaces: null,
  accueilCars: parDefaut,
  liens: parDefaut,
  photos: parDefaut,
};

export type Fermeture = {
  confirme: boolean;
  /** La cave telle qu'elle était. */
  cave: { id: string; nom: string; slug: string };
  /** Lignes par table : comptées sans confirmer, effacées avec. */
  lignes: Record<string, number>;
  equipe: { total: number; ailleurs: number };
  visites: { aVenir: number; payees: number };
  /** Messages et réponses pas encore partis. */
  messages: number;
  remboursementsEchoues: number;
  /** Le dernier téléchargement par la cave (« Mon compte ») de ses réservations ou de ses visiteurs, et combien de réservations ont changé depuis. Ses offres seules ne comptent pas. */
  telechargement: { le: Date; depuis: number } | null;
  /** Ce qui empêche de fermer. */
  blocages: string[];
  horsBase: { stripe: string | null; whatsapp: string | null; agendas: number; flux: boolean; photos: number };
  dossier: string | null;
  photos: "supprimees" | "restent" | "non_verifiees" | null;
  /** Des lignes écrites au moment de la fermeture : une relance les exporte et les efface. */
  restent: Record<string, number>;
};

/** Les lignes d'une cave dans toute table qui porte `cave_id`, même inconnue d'ici. Hors du rôle applicatif : il ne lit pas `retraits_equipe`. */
async function compter(tx: Transaction, caveId: string): Promise<Record<string, number>> {
  const { rows: tables } = await tx.execute<{ nom: string }>(sql`select table_name as nom from information_schema.columns
    where table_schema = 'public' and column_name = 'cave_id' and table_name <> 'journal' order by 1`);
  const comptes = tables.map(({ nom }) => sql`select ${nom}::text as nom, count(*)::int as n from ${sql.identifier(nom)} where cave_id = ${caveId}`);
  const { rows } = await tx.execute<{ nom: string; n: number }>(sql.join(comptes, sql` union all `));
  return Object.fromEntries(rows.map((r) => [r.nom, r.n]));
}

/** D-125 : d'un refus ou d'une suspension, il reste la fiche publique du registre visée. Sans elle, la même fiche se reprendrait sans contrôle. */
const marqueDeRefus = sql`case when ${s.journal.objet} = 'cave' and ${s.journal.action} in ('refusee', 'suspendue') and ${s.journal.details} ->> 'registre' is not null
  then jsonb_build_object('registre', ${s.journal.details} -> 'registre') else '{}'::jsonb end`;

/** Les lignes du journal qui disent encore qui ou quoi. */
const journalParlant = (caveId: string) =>
  and(eq(s.journal.caveId, caveId), ne(s.journal.action, "cave_fermee"), sql`(${s.journal.auteur} is not null or ${s.journal.details} <> ${marqueDeRefus})`);

async function compterRestes(tx: Transaction, caveId: string): Promise<Record<string, number>> {
  const tout = { ...(await compter(tx, caveId)), journal: await tx.$count(s.journal, journalParlant(caveId)) };
  return Object.fromEntries(Object.entries(tout).filter(([, n]) => n));
}

/** Ce que la fermeture va toucher. Laisse la transaction hors du rôle applicatif. */
async function examiner(tx: Transaction, cave: Cave, maintenant: Date, stockage: boolean): Promise<Fermeture> {
  await entrerDansLaCave(tx, cave.id);
  const { reservations: r, paiements: p, messagesVisiteur: mv, messagesCave: mc, demandes: d, journal: j } = s;
  const enFile = ["a_envoyer", "en_cours"] as const;
  // Un message en échec repart le soir tant qu'il lui reste des essais : effacé avant, il ne partirait jamais.
  const pasPartis = (t: typeof mv | typeof mc) => tx.$count(t, or(inArray(t.etat, [...enFile]), and(eq(t.etat, "echec"), lt(t.tentatives, TENTATIVES_MAX))));
  const aVenir = and(gte(r.date, dateLocale(maintenant)), inArray(r.statut, ["demandee", "confirmee"]));
  const remboursements = (etat: "en_attente" | "echoue") => tx.$count(p, and(eq(p.sens, "remboursement"), eq(p.etat, etat)));

  const [dernier] = await tx.select({ le: j.le }).from(j).where(and(eq(j.action, "donnees_telechargees"), sql`${j.details}->>'fichier' is distinct from 'offres'`)).orderBy(desc(j.le)).limit(1);
  const enAttente = await remboursements("en_attente");
  // Passé le délai, la page de Stripe reste ouverte : un visiteur peut encore payer (même règle que `libererPaiementsExpires`).
  const pageOuverte = new Date(maintenant.getTime() - SESSION_MINUTES * 60_000);
  const aPayer = await tx.$count(r, and(eq(r.statut, "a_payer"), or(isNull(r.tenueJusquAu), gte(r.tenueJusquAu, pageOuverte))));
  // Quel que soit le statut : la cave a pu annuler la réservation, ou le visiteur payer dans un autre onglet, et la page reste ouverte.
  const pagePossible = new Date(pageOuverte.getTime() - REGLES_PAIEMENT.tenueMinutes * 60_000);
  const pages = await tx.$count(p, and(eq(p.sens, "encaissement"), eq(p.fournisseur, "stripe"), gte(p.creeLe, pagePossible)));
  const photos = (await tx.$count(s.offrePhotos)) + cave.photos.length + (cave.logoUrl ? 1 : 0);
  const rapport = {
    confirme: false,
    cave: { id: cave.id, nom: cave.nom, slug: cave.slug },
    visites: {
      aVenir: await tx.$count(r, aVenir),
      payees: await tx.$count(r, and(aVenir, exists(tx.select({ id: p.id }).from(p).where(and(eq(p.reservationId, r.id), eq(p.sens, "encaissement"), eq(p.etat, "reussi")))))),
    },
    messages: (await pasPartis(mv)) + (await pasPartis(mc)) + (await tx.$count(d, inArray(d.envoi, [...enFile]))),
    remboursementsEchoues: await remboursements("echoue"),
    telechargement: dernier ? { le: dernier.le, depuis: await tx.$count(r, gt(r.modifieeLe, dernier.le)) } : null,
    blocages: [
      enAttente && `${enAttente} remboursement(s) en attente : la tâche du soir les règle, relance demain. S'ils y sont encore, le compte Stripe de la cave ne répond plus : la cave rembourse depuis Stripe, puis demande à Sam avant toute correction en base.`,
      aPayer && `${aPayer} réservation(s) à payer en ligne en ce moment : relance dans une heure.`,
      pages && !aPayer && `${pages} paiement(s) en ligne commencé(s) il y a moins d'une heure : la page de Stripe peut encore encaisser, relance dans une heure.`,
      photos && !stockage && `${photos} photo(s) et pas de stockage configuré : BLOB_READ_WRITE_TOKEN manque.`,
    ].filter((x): x is string => !!x),
    horsBase: { stripe: cave.paiementCompte, whatsapp: cave.whatsappNumero, agendas: await tx.$count(s.agendasExternes), flux: (await tx.$count(s.fluxJetons)) > 0, photos },
    dossier: null,
    photos: null,
    restent: {},
  };
  await sortirDuRoleApplicatif(tx);
  const equipe = await tx.select({ email: s.membres.email }).from(s.membres).where(eq(s.membres.caveId, cave.id));
  const ailleurs = await tx
    .selectDistinct({ email: s.membres.email })
    .from(s.membres)
    .where(and(ne(s.membres.caveId, cave.id), inArray(s.membres.email, equipe.map((m) => m.email))));
  return { ...rapport, lignes: await compter(tx, cave.id), equipe: { total: equipe.length, ailleurs: ailleurs.length } };
}

/** La ligne de `caves`, telle quelle : une écriture arrivée après la fermeture (Réglages resté ouvert) se voit à la différence. */
const ligneCave = async (tx: Transaction, caveId: string) => (await tx.execute<{ l: string }>(sql`select c::text as l from caves c where id = ${caveId}`)).rows[0]?.l;

/** Les sessions et les codes de ces adresses, sauf si elles servent encore dans une cave. */
async function oublierConnexions(tx: Transaction, emails: string[]) {
  for (const table of [s.sessions, s.codesConnexion]) {
    await tx.delete(table).where(and(inArray(table.email, emails), notExists(tx.select({ id: s.membres.id }).from(s.membres).where(eq(s.membres.email, table.email)))));
  }
}

/** Efface la cave dans la transaction ouverte. Rend les lignes effacées par table, la ligne vidée et les adresses de l'équipe. */
async function effacer(tx: Transaction, caveId: string, donnees: Awaited<ReturnType<typeof lireExport>>, validation: Cave["validation"]): Promise<{ lignes: Record<string, number>; vide: string | undefined; emails: string[] }> {
  const lignes: Record<string, number> = {};
  const vider = async (hors: boolean) => {
    for (const [nom, table] of Object.entries(TABLES_EFFACEES)) {
      if (HORS_DU_ROLE.includes(nom) === hors) lignes[nom] = (await tx.delete(table).where(eq(table.caveId, caveId))).rowCount ?? 0;
    }
  };
  // Les accords d'abord : supprimer un visiteur les emporterait sans les compter.
  await vider(true);
  await entrerDansLaCave(tx, caveId);
  await vider(false);
  await tx.update(s.caves).set({ ...CAVE_VIDE, slug: `fermee-${caveId}` }).where(eq(s.caves.id, caveId));
  await sortirDuRoleApplicatif(tx);

  const { membres, retraits_equipe: retraits } = donnees as { membres: (typeof s.membres.$inferSelect)[]; retraits_equipe: (typeof s.retraitsEquipe.$inferSelect)[] };
  const emails = [...new Set([...membres, ...retraits].map((x) => x.email))];
  await oublierConnexions(tx, emails);

  // Une cave validée au moment de partir est en règle : même une ancienne suspension s'oublie.
  await tx.update(s.journal).set({ auteur: null, details: validation === "validee" ? {} : marqueDeRefus }).where(and(eq(s.journal.caveId, caveId), ne(s.journal.action, "cave_fermee")));
  // La preuve, sans nom : ce qui est parti, et quel contrat avait été accepté.
  if (validation !== "fermee" || Object.values(lignes).some((n) => n)) {
    const conditions = membres.filter((m) => m.conditionsAccepteesLe).map((m) => ({ version: m.conditionsVersion, le: m.conditionsAccepteesLe }));
    await tx.insert(s.journal).values({ caveId, objet: "cave", objetId: caveId, action: "cave_fermee", details: { lignes, conditions } });
  }

  const restes = Object.entries(await compterRestes(tx, caveId));
  if (restes.length) throw new Error(`Refusé, rien n'est effacé : il resterait des lignes dans ${restes.map(([t, n]) => `${t} (${n})`).join(", ")}.`);
  return { lignes, vide: await ligneCave(tx, caveId), emails };
}

/** La cave a changé pendant la fermeture : écriture concurrente, attente croisée, ou réservation arrivée après l'instantané. */
const CODES_CONCURRENCE = ["40001", "40P01", "23503"];

export async function fermerCave(
  slug: string,
  dossier: string,
  { confirmer = false, b = base(), maintenant = new Date(), supprimerDossier }: { confirmer?: boolean; b?: Base; maintenant?: Date; /** `null` : pas de stockage configuré. */ supprimerDossier: ((prefixe: string) => Promise<void>) | null },
): Promise<Fermeture> {
  const cible = verifierDossier(dossier);
  let vide: string | undefined;
  let emails: string[] = [];
  const rapport = await b
    .transaction(
      async (tx): Promise<Fermeture> => {
        const [cave] = await tx.select().from(s.caves).where(eq(s.caves.slug, slug));
        if (!cave) throw new Error(`Cave inconnue : ${slug}`);
        if (cave.demonstration) throw new Error("Refusé : c'est une cave de démonstration.");
        if (confirmer) {
          // Offres puis cave, comme une réservation (D-126). Ce verrou arrête aussi tout ajout dans une table de la cave (clés étrangères).
          await entrerDansLaCave(tx, cave.id);
          await tx.select({ id: s.offres.id }).from(s.offres).where(eq(s.offres.caveId, cave.id)).orderBy(s.offres.id).for("update");
          await tx.select({ id: s.caves.id }).from(s.caves).where(eq(s.caves.id, cave.id)).for("update");
        }
        const f = await examiner(tx, cave, maintenant, !!supprimerDossier);
        if (!confirmer) return f;
        if (f.blocages.length) throw new Error(`Refusé, rien n'est effacé. ${f.blocages.join(" ")}`);
        const donnees = await lireExport(tx, cave.id);
        await ecrireExport(cible, slug, donnees, maintenant);
        try {
          const e = await effacer(tx, cave.id, donnees, cave.validation);
          ({ vide, emails } = e);
          return { ...f, confirme: true, dossier: cible, lignes: e.lignes };
        } catch (e) {
          // Rien n'est effacé : l'export ne vaut plus, et la relance veut un dossier vide. Tous ces fichiers sont à nous : `ecrireExport` refuse d'en écraser un.
          for (const table of TABLES_EXPORTEES) await rm(join(cible, `${table}.json`), { force: true });
          throw e;
        }
      },
      { isolationLevel: "repeatable read", accessMode: confirmer ? "read write" : "read only" },
    )
    .catch((e) => {
      const cause = (e.cause ?? e) as { code?: string; table?: string };
      if (!CODES_CONCURRENCE.includes(cause.code ?? "")) throw e;
      throw new Error(`La cave a changé pendant la fermeture : rien n'est effacé. Relance la même commande.${cause.table ? ` (table ${cause.table})` : ""}`, { cause: e });
    });
  if (!confirmer) return rapport;

  if (supprimerDossier) {
    rapport.photos = await supprimerDossier(`caves/${rapport.cave.id}/`).then(
      () => "supprimees" as const,
      (e) => {
        console.error("Stockage des photos :", e instanceof Error ? e.message : e);
        return "restent" as const;
      },
    );
  } else rapport.photos = "non_verifiees";
  // Une écriture en cours au moment du verrou échappe à l'instantané. Relue ici, dans une transaction neuve.
  rapport.restent = await b.transaction(async (tx) => {
    // Deux caves de la même personne fermées en même temps se voyaient encore l'une l'autre : la dernière finit ici.
    await oublierConnexions(tx, emails);
    await tx.execute(sql`select set_config('app.cave_id', ${rapport.cave.id}, true)`);
    const restes = await compterRestes(tx, rapport.cave.id);
    return (await ligneCave(tx, rapport.cave.id)) === vide ? restes : { ...restes, caves: 1 };
  });
  return rapport;
}

/** Il reste quelque chose à effacer : la commande sort en erreur. */
export const aRelancer = (f: Fermeture) => f.photos === "restent" || Object.keys(f.restent).length > 0;

const enLignes = (n: Record<string, number>) => Object.entries(n).filter(([, x]) => x).map(([t, x]) => `${t} : ${x}`).join(", ") || "aucune";

/** Ce que la commande affiche. Aucun nom de visiteur. */
export function texteFermeture(f: Fermeture): string {
  const { horsBase: h, telechargement: t } = f;
  return [
    `${f.cave.nom} (${f.cave.slug}), ${f.cave.id}`,
    `Lignes ${f.confirme ? "effacées" : "à effacer"} : ${enLignes(f.lignes)}`,
    `Équipe : ${f.equipe.total}, dont ${f.equipe.ailleurs} aussi dans une autre cave`,
    `Visites à venir : ${f.visites.aVenir}, dont ${f.visites.payees} payées en ligne. La cave les reprend dans son carnet.`,
    `Messages pas encore partis : ${f.messages}. Remboursements échoués : ${f.remboursementsEchoues}.`,
    `Dernier téléchargement des réservations ou des visiteurs par la cave : ${t ? `${t.le.toLocaleString("fr-CH", { timeZone: "Europe/Zurich" })}. Réservations créées ou changées : ${t.depuis} depuis.` : "jamais"}`,
    ...f.blocages.map((x) => `Bloque : ${x}`),
    "",
    "À faire à la main :",
    `- Stripe : ${h.stripe ? `détacher ${h.stripe} de la plateforme. Le compte et ses paiements restent à la cave. Comparer d'abord ses derniers paiements avec paiements.json : un avis de Stripe en retard ne remboursera plus personne.` : "rien, aucun compte relié."}`,
    `- WhatsApp : ${h.whatsapp ? `retirer l'accès d'EnCave au ${h.whatsapp} chez Meta.` : "rien, aucun numéro relié."}`,
    `- Agendas : ${h.agendas} relié(s), EnCave ne les lit plus. ${h.flux ? "La cave retire le calendrier EnCave de son agenda." : ""}`,
    "- Brevo : effacer les adresses de la cave et de ses visiteurs dans l'historique des envois.",
    "",
    ...(f.confirme
      ? [
          `Cave fermée, devenue fermee-${f.cave.id}. Export dans ${f.dossier} : il contient des données personnelles, remets-le à la cave, puis supprime-le.`,
          f.photos === "supprimees" ? "Photos supprimées." : f.photos === "restent" ? "Attention, il reste des photos dans le stockage." : "Photos : stockage non configuré, rien n'a été vérifié.",
          ...(Object.keys(f.restent).length ? [`Attention, des lignes sont arrivées pendant la fermeture : ${enLignes(f.restent)}.`] : []),
          ...(aRelancer(f) ? [`Pour finir : pnpm cave:fermer fermee-${f.cave.id} <autre dossier> --confirmer`] : []),
        ]
      : [`Photos à supprimer : ${h.photos}`, ...(h.photos ? ["L'export ne contient pas les images : la cave les récupère avant, la fermeture les supprime."] : []), "Rien n'a été modifié. Pour fermer la cave, relance avec --confirmer."]),
  ].join("\n");
}
