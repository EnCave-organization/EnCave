/**
 * E4 — Préparer et envoyer les messages : au visiteur (confirmation, modification, annulation, prix, rappel)
 * et à la cave (alertes, résumé du soir, bilan du mois).
 *
 * Garde-fou (D-064) : chaque message passe par `decisionEnvoi`. En mode essai (par défaut), il est rendu,
 * gardé et visible dans EnCave, et rien ne part. L'appel au service d'e-mail se fait hors transaction (D-057).
 */
import { and, asc, eq, inArray, isNull, lt, ne, not, notInArray, or, sql, type SQL } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction } from "./client";
import { preparerBilan } from "./bilan";
import { pourChaqueCave } from "./soir";
import type { Cave } from "./offres";
import { lieuDans, optionsReserveesDans } from "@/domaine/offres/regles";
import { caves, membres, messagesCave, messagesVisiteur, modelesMessages, offreOptions, offreTextes, offres, paiements, reservations, visiteurs } from "./schema";
import { empreinteMessages, empreinteModele, ReglagePerime } from "@/domaine/caves/empreinte";
import { envoyerEmail, type Email } from "@/connecteurs/brevo/client";
import { composerBilan, rendreBilan, type ChiffresCourriel } from "@/domaine/bilan/courriel";
import { moisAEnvoyer } from "@/domaine/bilan/regles";
import { ajouterJours, dateLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { fichierAgenda, uidReservation } from "@/domaine/notifications/ics";
import {
  configEnvoi,
  configPourCave,
  decisionEnvoi,
  redirigerEnTest,
  ERREUR_DE,
  ERREUR_PREVENU,
  ETAT_DE,
  rappelDu,
  rendreAlerte,
  etatLien,
  rendreMessageVisiteur,
  rendreResume,
  REPRISE_EN_COURS_MINUTES,
  TENTATIVES_MAX,
  type ConfigEnvoi,
  type DonneesMessage,
  type EtatEnvoi,
  type MessageRendu,
  type TypeAlerte,
} from "@/domaine/notifications/regles";
import { MODELES_DEPART, type Modele } from "@/domaine/notifications/textes";
import { payeNet, verseEnLigne } from "@/domaine/paiement/regles";
import { avisPermis, lienAvisValide, merciDu, MESSAGE_LIEN_AVIS } from "@/domaine/jour/regles";
import { adresseApp } from "@/lib/url-site";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { refusTelephoneCave, STATUTS_ANNULES, type OptionReservee, type TypeMessage } from "@/domaine/reservations/regles";

/** L'adresse publique de l'application, pour les liens des messages. */
export { adresseApp };

/** E4.3 — Le lien personnel d'une réservation. */
export const lienPersonnel = (adresse: string, slug: string, jeton: string) => `${adresse}/v/${slug}/${jeton}`;

export type Envoyeur = (e: Email) => Promise<{ id: string | null }>;

export type OptionsEnvoi = {
  maintenant: Date;
  config?: ConfigEnvoi;
  adresse?: string;
  /** Pour les tests : remplace l'appel à Brevo. */
  envoyer?: Envoyeur;
};

/* ---------- Préparer ---------- */

/** E4.4 — Une alerte à la cave, si elle l'a demandée. Appelée dans la transaction de l'action. */
export async function alerterCave(tx: Transaction, caveId: string, reservationId: string, type: Exclude<TypeAlerte, "resume">, details: object = {}) {
  const [c] = await tx.select({ alertes: caves.alertes }).from(caves).where(eq(caves.id, caveId));
  if (!c?.alertes.includes(type)) return;
  await tx.insert(messagesCave).values({ caveId, type, reservationId, details });
}

/** La visite n'a pas encore commencé, à l'heure suisse. */
export const visiteAVenir = (maintenant: Date) => sql`(${reservations.date} + ${reservations.heure}::time) at time zone 'Europe/Zurich' > ${maintenant.toISOString()}::timestamptz`;

/**
 * E2.4 — Le visiteur est prévenu de la fermeture, pour la date de sa réservation : par téléphone, ou par un message parti ou en route.
 * Un échec qui sera retenté est en route : le rappel partirait avec lui. Sans essai restant, il ne compte plus.
 * L'écran, lui, dit « Pas parti » dès le premier échec (`etatPrevenu`) ; `reservations` vient de la requête autour.
 */
export const prevenuDeFermeture = sql<boolean>`exists (select 1 from fermetures_prevenus p left join messages_visiteur mf on mf.id = p.message_id
  where p.reservation_id = reservations.id and p.date = reservations.date
    and (p.moyen = 'telephone' or mf.etat in ('a_envoyer', 'en_cours', 'envoye') or (mf.etat = 'echec' and mf.tentatives < ${TENTATIVES_MAX}) or mf.erreur = ${ERREUR_PREVENU}))`;

/** D-184 — Une demande qui attend encore la réponse de la cave : ni prix déjà envoyé, ni visite passée. */
const attendLaCave = (maintenant: Date) => and(eq(reservations.statut, "demandee"), sql`${reservations.devis} is distinct from 'envoye'`, visiteAVenir(maintenant));

/**
 * La tâche du soir pour une cave (E4.2, E4.5, règle E3) : rappels de demain, résumé de demain,
 * demandes restées sans réponse. Ne prépare jamais deux fois la même chose.
 */
export function preparerSoir(cave: Cave, maintenant: Date, b?: Base): Promise<{ rappels: number; resume: boolean; demandes: number; mercis: number }> {
  const demain = ajouterJours(dateLocale(maintenant), 1);
  const hier = ajouterJours(dateLocale(maintenant), -1);
  return avecCave(
    cave.id,
    async (tx) => {
      // La tâche lancée deux fois au même instant (Vercel peut la rejouer) : la seconde attend et ne trouve plus rien à faire (audit n° 9).
      // Un verrou propre à la tâche du soir, pas celui de la cave : il ne croise jamais une réservation ou un paiement en cours.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`soir:${cave.id}`}))`);
      const attendues = await tx
        .select({ id: reservations.id, statut: reservations.statut, date: reservations.date, heure: reservations.heure, creeeLe: reservations.creeeLe, langue: reservations.langue, email: visiteurs.email, prevenu: prevenuDeFermeture })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(and(eq(reservations.date, demain), inArray(reservations.statut, ["confirmee", "demandee"])));
      const candidates = attendues.filter((r) => r.statut === "confirmee");
      const dejaFaits = candidates.length
        ? await tx
            .select({ id: messagesVisiteur.reservationId })
            .from(messagesVisiteur)
            .where(and(inArray(messagesVisiteur.reservationId, candidates.map((c) => c.id)), eq(messagesVisiteur.type, "rappel"), sql`${messagesVisiteur.details}->>'date' = ${demain}`))
        : [];
      const rappels = candidates.filter((r) => r.email && !r.prevenu && rappelDu(r, demain) && !dejaFaits.some((d) => d.id === r.id));
      if (rappels.length) {
        await tx.insert(messagesVisiteur).values(rappels.map((r) => ({ caveId: cave.id, reservationId: r.id, type: "rappel" as const, langue: r.langue, details: { date: demain } })));
      }

      let resume = false;
      // Une journée vide n'envoie rien : la cave n'apprend pas à ne plus ouvrir le résumé.
      if (attendues.length && cave.alertes.includes("resume")) {
        const ajout = await tx.insert(messagesCave).values({ caveId: cave.id, type: "resume", jour: demain }).onConflictDoNothing().returning({ id: messagesCave.id });
        resume = ajout.length > 0;
      }

      let demandes = 0;
      if (cave.alertes.includes("demande")) {
        // Pour demain, le délai de réponse finirait trop tard :
        // le résumé dit déjà la demande ; la cave qui l'a coupé est relancée la veille.
        const veille = cave.alertes.includes("resume") ? undefined : eq(reservations.date, demain);
        const enRetard = await tx
          .select({ id: reservations.id })
          .from(reservations)
          .where(and(attendLaCave(maintenant), or(lt(reservations.tenueJusquAu, maintenant), veille)));
        const deja = enRetard.length
          ? await tx
              .select({ id: messagesCave.reservationId })
              .from(messagesCave)
              .where(and(eq(messagesCave.type, "demande"), inArray(messagesCave.reservationId, enRetard.map((r) => r.id))))
          : [];
        const nouvelles = enRetard.filter((r) => !deja.some((d) => d.id === r.id));
        if (nouvelles.length) await tx.insert(messagesCave).values(nouvelles.map((r) => ({ caveId: cave.id, type: "demande" as const, reservationId: r.id })));
        demandes = nouvelles.length;
      }
      const mercis = await preparerMercis(tx, cave, hier, maintenant);
      return { rappels: rappels.length, resume, demandes, mercis };
    },
    b,
  );
}

/**
 * E7.4 et E7.5 — Le merci du lendemain, dans la langue du visiteur, aux seuls visiteurs venus (jamais aux absents).
 * L'invitation à laisser un avis s'y joint une fois par visiteur et par année, si la cave a donné son lien.
 */
async function preparerMercis(tx: Transaction, cave: Cave, hier: string, maintenant: Date): Promise<number> {
  const venues = await tx
    .select({ id: reservations.id, statut: reservations.statut, date: reservations.date, langue: reservations.langue, visiteurId: visiteurs.id, email: visiteurs.email, avisInviteLe: visiteurs.avisInviteLe })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(and(eq(reservations.date, hier), eq(reservations.statut, "venue")));
  // Un merci par visiteur et par jour, même s'il a fait deux visites (relecture E7).
  const candidats = venues.filter((r, i) => merciDu(r, hier) && venues.findIndex((x) => x.visiteurId === r.visiteurId) === i);
  if (!candidats.length) return 0;
  // Une invitation encore en file peut partir au prochain essai. Ne pas la doubler.
  const enAttente = and(
    sql`${messagesVisiteur.details}->>'avis' is not null`,
    or(inArray(messagesVisiteur.etat, ["a_envoyer", "en_cours"]),
      and(eq(messagesVisiteur.etat, "echec"), lt(messagesVisiteur.tentatives, TENTATIVES_MAX))),
  );
  const deja = await tx
    .select({ visiteurId: reservations.visiteurId, date: reservations.date })
    .from(messagesVisiteur)
    .innerJoin(reservations, eq(reservations.id, messagesVisiteur.reservationId))
    .where(and(
      eq(messagesVisiteur.type, "remerciement"),
      inArray(reservations.visiteurId, candidats.map((c) => c.visiteurId)),
      or(eq(reservations.date, hier), enAttente),
    ));
  const lien = lienAvisValide(cave.lienAvisGoogle);
  const nouveaux = candidats
    .filter((r) => !deja.some((d) => d.date === hier && d.visiteurId === r.visiteurId))
    .map((r) => {
      const avis = lien && !deja.some((d) => d.visiteurId === r.visiteurId) && avisPermis(r.avisInviteLe, maintenant);
      return { caveId: cave.id, reservationId: r.id, type: "remerciement" as const, langue: r.langue, details: avis ? { avis: lien } : {} };
    });
  if (!nouveaux.length) return 0;
  await tx.insert(messagesVisiteur).values(nouveaux);
  return nouveaux.length;
}

/* ---------- Envoyer ---------- */

type Pret = {
  inviteId?: string;
  table: "visiteur" | "cave";
  id: string;
  /** Qui signe l'e-mail ; sans lui, la cave. */
  expediteur?: string;
  destinataire: string | null;
  nom: string;
  rendu: MessageRendu;
  pieces: { nom: string; contenu: string }[];
  decision: ReturnType<typeof decisionEnvoi>;
};

/**
 * Un message que le visiteur a encore besoin de recevoir. Pour une visite à venir, selon où en est la réservation :
 * une demande attend son accusé de réception ou son dernier prix, une visite confirmée n'en veut plus (ils diraient le contraire),
 * une visite annulée n'attend que l'annulation. D'un prix ou d'un changement refait, seul le dernier compte. Un remboursement, annoncé seul ou avec l'annulation, compte toujours : c'est de l'argent.
 */
export function messageUtile(tx: Transaction, maintenant: Date) {
  const visites = (condition: SQL | undefined) => tx.select({ id: reservations.id }).from(reservations).where(condition);
  const pour = (types: TypeMessage[], condition: SQL | undefined) =>
    and(inArray(messagesVisiteur.type, types), inArray(messagesVisiteur.reservationId, visites(and(aVenir, condition))));
  const aVenir = visiteAVenir(maintenant);
  const enAttente = eq(reservations.statut, "demandee");
  const prixEnvoye = sql`${reservations.devis} is not distinct from 'envoye'`;
  // Un rappel vaut pour la date où il a été préparé : visite déplacée, un autre partira la veille de la nouvelle date.
  const bonneDate = sql`coalesce(${messagesVisiteur.details}->>'date', ${reservations.date}::text) = ${reservations.date}::text`;
  // E2.4 — La ligne de `fermetures_prevenus` part avec la fermeture retirée, et ne vaut que pour sa date : déplacée, la visite n'est plus un jour fermé.
  const encoreFerme = sql`exists (select 1 from fermetures_prevenus p where p.message_id = ${messagesVisiteur.id} and p.date = ${reservations.date})`;
  // Un changement noté sans adresse e-mail n'est jamais parti : il n'efface pas le précédent, qui repart avec la date à jour.
  const remplace = sql`exists (select 1 from messages_visiteur suivant where suivant.reservation_id = ${messagesVisiteur.reservationId} and suivant.type = ${messagesVisiteur.type} and suivant.cree_le > ${messagesVisiteur.creeLe}
    and not (suivant.type = 'modification' and suivant.etat = 'bloque' and suivant.erreur is not distinct from ${ERREUR_DE.sans_adresse}))`;
  return or(
    eq(messagesVisiteur.type, "remboursement"),
    sql`${messagesVisiteur.details}->>'remboursementId' is not null`,
    pour(["demande_recue"], and(enAttente, not(prixEnvoye))),
    and(pour(["devis"], and(enAttente, prixEnvoye)), not(remplace)),
    and(pour(["modification"], notInArray(reservations.statut, [...STATUTS_ANNULES])), not(remplace)),
    pour(["confirmation"], notInArray(reservations.statut, [...STATUTS_ANNULES])),
    pour(["rappel"], and(notInArray(reservations.statut, [...STATUTS_ANNULES]), bonneDate, not(prevenuDeFermeture))),
    pour(["fermeture"], and(eq(reservations.statut, "confirmee"), encoreFerme)),
    pour(["annulation"], undefined),
  );
}

/** Les messages à envoyer : jamais tentés, ou à reprendre (interrompus, en échec avec des tentatives restantes) si `reprise` le permet. */
function aReprendre(t: typeof messagesVisiteur | typeof messagesCave, maintenant: Date, reprise?: SQL) {
  const interrompu = new Date(maintenant.getTime() - REPRISE_EN_COURS_MINUTES * 60_000);
  return or(
    // Remis en file après un essai (e-mail corrigé) : c'est une reprise, qui doit encore avoir un sens.
    and(eq(t.etat, "a_envoyer"), or(isNull(t.tenteLe), reprise ?? sql`true`)),
    and(or(and(eq(t.etat, "en_cours"), lt(t.tenteLe, interrompu)), and(eq(t.etat, "echec"), lt(t.tentatives, TENTATIVES_MAX))), reprise),
  );
}

/**
 * Envoie tout ce qui attend pour une cave. Trois temps : réserver les messages et les rendre (une transaction),
 * envoyer (hors transaction), noter le résultat (une transaction). Deux appels en même temps n'envoient jamais deux fois.
 */
export async function envoyerPourCave(cave: Cave, o: OptionsEnvoi, b?: Base): Promise<Record<EtatEnvoi, number>> {
  const config = configPourCave(o.config ?? configEnvoi(process.env), cave.demonstration);
  const adresse = o.adresse ?? adresseApp();
  const prets = await avecCave(
    cave.id,
    async (tx) => {
      // D-125 : la cave peut avoir été suspendue depuis le lancement de la tâche.
      const [etat] = await tx.select({ validation: caves.validation, bilanDuMois: caves.bilanDuMois }).from(caves).where(eq(caves.id, cave.id)).for("share");
      // E4.8 — Un bilan arrêté entre-temps, trop vieux, ou d'une cave suspendue ne part plus, même repris après une coupure.
      const moisBilan = etat?.validation === "validee" && etat.bilanDuMois ? moisAEnvoyer(o.maintenant) : null;
      const utile = messageUtile(tx, o.maintenant);
      const mv = etat?.validation !== "validee" ? [] : await tx
        .update(messagesVisiteur)
        .set({ etat: "en_cours", tenteLe: o.maintenant, tentatives: sql`${messagesVisiteur.tentatives} + 1` })
        // Aucun message n'est renvoyé vers une visite passée ; le merci, lui, vient après, et le remboursement compte toujours.
        // « Nous sommes fermés » et le rappel se contrôlent dès le premier essai : la cave a pu déplacer, rouvrir ou appeler juste avant.
        .where(and(aReprendre(messagesVisiteur, o.maintenant, or(eq(messagesVisiteur.type, "remerciement"), utile)), or(notInArray(messagesVisiteur.type, ["fermeture", "rappel"]), utile)))
        .returning();
      const mc = await tx
        .update(messagesCave)
        .set({ etat: "en_cours", tenteLe: o.maintenant, tentatives: sql`${messagesCave.tentatives} + 1` })
        .where(and(aReprendre(messagesCave, o.maintenant), or(ne(messagesCave.type, "bilan"), moisBilan ? eq(messagesCave.jour, moisBilan) : undefined),
          // Une relance restée en panne ne repart pas si la cave a répondu entre-temps, ou si la visite est passée.
          or(ne(messagesCave.type, "demande"), inArray(messagesCave.reservationId, tx.select({ id: reservations.id }).from(reservations).where(attendLaCave(o.maintenant))))))
        .returning();
      if (!mv.length && !mc.length) return [];
      // Avant validation, l'adresse modifiable de la cave ne doit pas rediriger ses alertes vers un tiers.
      let destinataire = cave.email;
      if (mc.length && etat?.validation !== "validee") {
        const [inscrit] = await tx.select({ email: membres.email }).from(membres)
          .where(sql`${membres.conditionsAccepteesLe} is not null`).orderBy(membres.ajouteLe).limit(1);
        destinataire = inscrit?.email ?? "";
      }
      const rendus = [...(await rendreVisiteurs(tx, cave, mv, adresse, o.maintenant)), ...(await rendreCave(tx, { ...cave, email: destinataire }, mc, adresse))].map((p) => ({
        ...p,
        decision: decisionEnvoi(config, p.destinataire),
      }));
      // Ce qui ne part pas est noté tout de suite ; ce qui part attend le résultat de l'envoi.
      for (const p of rendus) {
        const t = p.table === "visiteur" ? messagesVisiteur : messagesCave;
        // Déjà en échec, et l'e-mail a été retiré depuis : le message reste « À faire », il ne s'oublie pas en silence.
        const adresseRetiree = p.decision === "sans_adresse" && (mv.find((m) => m.id === p.id)?.tentatives ?? 0) > 1;
        const fin = p.decision === "envoyer" ? {} : { etat: adresseRetiree ? ("echec" as const) : ETAT_DE[p.decision], erreur: ERREUR_DE[p.decision] ?? null };
        await tx.update(t).set({ destinataire: p.destinataire, sujet: p.rendu.sujet, ...fin }).where(eq(t.id, p.id));
      }
      return rendus;
    },
    b,
  );

  const envoyer: Envoyeur = o.envoyer ?? ((e) => envoyerEmail(e, { cle: config.cle! }));
  const invites: string[] = [];
  const resultats: { p: Pret; ok: boolean; erreur?: string }[] = [];
  for (const p of prets.filter((x) => x.decision === "envoyer")) {
    try {
      const email = redirigerEnTest(config, {
        de: { nom: p.expediteur ?? cave.nom, email: config.expediteur ?? "" },
        a: { nom: p.nom, email: p.destinataire! },
        repondreA: p.table === "visiteur" && cave.email ? { nom: cave.nom, email: cave.email } : null,
        sujet: p.rendu.sujet,
        html: p.rendu.html,
        texte: p.rendu.texte,
        pieces: p.pieces,
      });
      await envoyer(email);
      // Une redirection de test ne consomme pas l'invitation du visiteur.
      if (p.inviteId && email.a.email === p.destinataire) invites.push(p.inviteId);
      resultats.push({ p, ok: true });
    } catch (e) {
      resultats.push({ p, ok: false, erreur: e instanceof Error ? e.message : "Erreur inconnue." });
    }
  }
  if (resultats.length) {
    await avecCave(
      cave.id,
      async (tx) => {
        if (invites.length) await tx.update(visiteurs).set({ avisInviteLe: o.maintenant }).where(inArray(visiteurs.id, invites));
        for (const r of resultats) {
          const t = r.p.table === "visiteur" ? messagesVisiteur : messagesCave;
          await tx
            .update(t)
            .set(r.ok ? { etat: "envoye", envoyeLe: new Date(), erreur: null } : { etat: "echec", erreur: r.erreur })
            .where(eq(t.id, r.p.id));
        }
      },
      b,
    );
  }
  const compte = { a_envoyer: 0, en_cours: 0, envoye: 0, simule: 0, bloque: 0, echec: 0 } as Record<EtatEnvoi, number>;
  for (const p of prets) if (p.decision !== "envoyer") compte[ETAT_DE[p.decision]]++;
  for (const r of resultats) compte[r.ok ? "envoye" : "echec"]++;
  return compte;
}

type TexteEnBase = typeof offreTextes.$inferSelect;
const lireTextes = async (tx: Transaction, offreIds: string[]): Promise<TexteEnBase[]> =>
  offreIds.length ? tx.select().from(offreTextes).where(inArray(offreTextes.offreId, offreIds)) : [];

/** Les titres relus des offres, par langue : un visiteur ne lit que des textes relus dans sa langue (E1.7, règle E4). */
function titresParLangue(t: TexteEnBase[]) {
  return (offreId: string, langue: Langue) => t.find((x) => x.offreId === offreId && x.langue === langue && (x.etat === "relu" || langue === LANGUE_DE_SAISIE))?.titre.trim() || null;
}

/** E4.1 — Le lieu dit au visiteur dans sa langue (traduction relue, sinon le lieu de l'offre). */
function lieuxParLangue(t: TexteEnBase[], cave: Pick<Cave, "adresse">) {
  return (o: { id: string; lieu: string }, langue: Langue) => lieuDans({ lieu: o.lieu, textes: t.filter((x) => x.offreId === o.id) }, langue, cave.adresse);
}

/** E1.5 — Les options prises, dites au visiteur dans sa langue. Une requête pour tout l'envoi, aucune si personne n'en a pris. */
async function optionsParLangue(tx: Transaction, t: TexteEnBase[], rs: (typeof reservations.$inferSelect)[]) {
  const ids = [...new Set(rs.filter((r) => (r.options as OptionReservee[]).length).map((r) => r.offreId))];
  const toutes = ids.length ? await tx.select().from(offreOptions).where(inArray(offreOptions.offreId, ids)).orderBy(asc(offreOptions.position)) : [];
  return (r: typeof reservations.$inferSelect, langue: Langue) =>
    optionsReserveesDans({ options: toutes.filter((o) => o.offreId === r.offreId), textes: t.filter((x) => x.offreId === r.offreId) }, r.options as OptionReservee[], langue);
}

async function modelesDeLaCave(tx: Transaction) {
  const m = await tx.select().from(modelesMessages);
  return (type: TypeMessage, langue: Langue): Modele => m.find((x) => x.type === type && x.langue === langue) ?? MODELES_DEPART[type][langue];
}

type MessageARendre = Pick<typeof messagesVisiteur.$inferSelect, "reservationId" | "type" | "langue" | "details">;

/** Ce qu'il faut pour rendre ces messages, un résultat par message : l'envoi et l'aperçu avant l'envoi disent la même chose. */
export async function donneesMessages(tx: Transaction, cave: Cave, mv: MessageARendre[], adresse: string, maintenant: Date) {
  if (!mv.length) return [];
  const rs = await tx
    .select({ r: reservations, v: visiteurs })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(inArray(reservations.id, [...new Set(mv.map((m) => m.reservationId))]));
  const os = await tx.select().from(offres).where(inArray(offres.id, [...new Set(rs.map((x) => x.r.offreId))]));
  const textes = await lireTextes(tx, os.map((x) => x.id));
  const titre = titresParLangue(textes);
  const lieu = lieuxParLangue(textes, cave);
  const options = await optionsParLangue(tx, textes, rs.map((x) => x.r));
  const modele = await modelesDeLaCave(tx);
  // E8.5 — Ce qui est payé en ligne, pour le reçu dans la confirmation et le rappel. Une requête pour tout l'envoi.
  const argent = await tx.select().from(paiements).where(inArray(paiements.reservationId, rs.map((x) => x.r.id)));
  const payePour = (id: string) => {
    const ms = argent.filter((p) => p.reservationId === id);
    const verse = verseEnLigne(ms);
    const moyen = ms.filter((p) => p.sens === "encaissement" && p.etat === "reussi").at(-1)?.moyen;
    return verse > 0 ? { centimes: payeNet(ms), verse, moyen: moyen ?? null } : null;
  };
  return mv.map((m) => {
    const { r, v } = rs.find((x) => x.r.id === m.reservationId)!;
    const o = os.find((x) => x.id === r.offreId)!;
    const details = m.details as Record<string, unknown>;
    // E2.4 — Relu après un déplacement, « nous sommes fermés » garde la date qu'il annonçait.
    const quand = m.type === "fermeture" && details.date !== r.date ? { date: String(details.date), heure: String(details.heure) } : { date: r.date, heure: r.heure };
    const donnees: DonneesMessage = {
      etat: etatLien(r, r.annulationGratuiteHeures, maintenant),
      remboursement: details.remboursementId
        ? argent.find((p) => p.reservationId === r.id && p.sens === "remboursement" && p.id === details.remboursementId)?.etat
        : undefined,
      type: m.type,
      langue: m.langue,
      cave: { nom: cave.nom, telephone: cave.telephone, signature: cave.signature, email: !!cave.email },
      offreTitre: titre(o.id, m.langue),
      typeOffre: o.type,
      ...quand,
      personnes: r.adultes + r.enfants,
      lieu: lieu(o, m.langue),
      infosPratiques: o.infosPratiques,
      modePrix: o.modePrix,
      montantCentimes: r.montantCentimes,
      options: options(r, m.langue),
      numero: r.numero,
      nom: v.nom,
      // Le lien personnel ne va pas dans le navigateur de la cave pour un message qui ne l'écrit pas (docs/SECURITY.md).
      lien: m.type === "fermeture" ? null : lienPersonnel(adresse, cave.slug, r.jeton),
      details,
      modele: modele(m.type, m.langue),
      paye: payePour(r.id),
    };
    return { donnees, r, v, o };
  });
}

async function rendreVisiteurs(tx: Transaction, cave: Cave, mv: (typeof messagesVisiteur.$inferSelect)[], adresse: string, maintenant: Date): Promise<Omit<Pret, "decision">[]> {
  const lus = await donneesMessages(tx, cave, mv, adresse, maintenant);
  return mv.map((m, i) => {
    const { donnees, r, v, o } = lus[i];
    const rendu = rendreMessageVisiteur(donnees);
    const avecAgenda = m.type === "confirmation" || m.type === "modification" || m.type === "rappel";
    const debut = instantDepuis(r.date, r.heure);
    const pieces =
      avecAgenda && debut
        ? [
            {
              nom: `${cave.slug}-${r.numero}.ics`,
              contenu: fichierAgenda({
                uid: uidReservation(r.id),
                debut,
                dureeMinutes: o.dureeMinutes ?? cave.offreDureeMinutesDefaut,
                titre: `${donnees.offreTitre ?? rendu.sujet} · ${cave.nom}`,
                lieu: donnees.lieu,
                description: donnees.lien!,
                maintenant,
              }),
            },
          ]
        : [];
    return { table: "visiteur" as const, id: m.id, inviteId: m.type === "remerciement" && donnees.details.avis ? v.id : undefined, destinataire: v.email, nom: v.nom, rendu, pieces };
  });
}

async function rendreCave(tx: Transaction, cave: Cave, mc: (typeof messagesCave.$inferSelect)[], adresse: string): Promise<Omit<Pret, "decision">[]> {
  if (!mc.length) return [];
  const ids = [...new Set(mc.map((m) => m.reservationId).filter((x): x is string => !!x))];
  const jours = [...new Set(mc.map((m) => (m.type === "bilan" ? null : m.jour)).filter((x): x is string => !!x))];
  const rs = await tx
    .select({ r: reservations, nom: visiteurs.nom, telephone: visiteurs.telephone, email: visiteurs.email })
    .from(reservations)
    .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
    .where(or(ids.length ? inArray(reservations.id, ids) : sql`false`, jours.length ? inArray(reservations.date, jours) : sql`false`))
    .orderBy(asc(reservations.heure));
  const titre = titresParLangue(await lireTextes(tx, [...new Set(rs.map((x) => x.r.offreId))]));
  const titreFr = (offreId: string) => titre(offreId, LANGUE_DE_SAISIE) ?? "Sans titre";
  const espace = `${adresse}/cave/${cave.slug}`;
  return mc.map((m) => {
    let rendu: MessageRendu;
    if (m.type === "bilan") {
      // Préparé seulement si le mois a de quoi remplir l'e-mail (`preparerBilan`).
      const modele = composerBilan(m.details as ChiffresCourriel)!;
      rendu = rendreBilan(modele, { caveNom: cave.nom, lien: `${espace}/reservations`, lienReglages: `${espace}/reglages/messages` });
    } else if (m.type === "resume") {
      const lignes = rs
        .filter((x) => x.r.date === m.jour && !STATUTS_ANNULES.includes(x.r.statut))
        .map((x) => ({ heure: x.r.heure, titreOffre: titreFr(x.r.offreId), nom: x.nom, personnes: x.r.adultes + x.r.enfants, langue: x.r.langue, statut: x.r.statut, options: x.r.options as OptionReservee[], remarques: x.r.remarques }));
      rendu = rendreResume({ caveNom: cave.nom, date: m.jour!, lignes, lien: `${espace}/agenda?v=jour&d=${m.jour}` });
    } else {
      const x = rs.find((y) => y.r.id === m.reservationId)!;
      rendu = rendreAlerte({
        type: m.type,
        caveNom: cave.nom,
        titreOffre: titreFr(x.r.offreId),
        date: x.r.date,
        heure: x.r.heure,
        personnes: x.r.adultes + x.r.enfants,
        nom: x.nom,
        telephone: x.telephone,
        email: x.email,
        options: x.r.options as OptionReservee[],
        remarques: x.r.remarques,
        langue: x.r.langue,
        lien: `${espace}/reservations/${x.r.id}`,
        details: m.details as Record<string, unknown>,
        demande: (m.details as { demande?: boolean }).demande === true,
      });
    }
    return { table: "cave" as const, id: m.id, expediteur: m.type === "bilan" ? "EnCave" : undefined, destinataire: cave.email, nom: cave.nom, rendu, pieces: [] };
  });
}

/* ---------- Lire ---------- */

/** E4.1 — Un message tel que le visiteur le reçoit (aperçu dans la fiche de la réservation). */
export async function apercuMessage(cave: Cave, messageId: string, b?: Base): Promise<(MessageRendu & { etat: EtatEnvoi; destinataire: string | null; erreur: string | null; envoyeLe: Date | null; langue: Langue }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(messageId)) return null;
  return avecCave(
    cave.id,
    async (tx) => {
      const [m] = await tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.id, messageId));
      if (!m) return null;
      const [p] = await rendreVisiteurs(tx, cave, [m], adresseApp(), new Date());
      return { ...p.rendu, etat: m.etat, destinataire: m.destinataire ?? p.destinataire, erreur: m.erreur, envoyeLe: m.envoyeLe, langue: m.langue };
    },
    b,
  );
}

/** E4.6 — Aperçu d'un modèle avec une vraie réservation de la cave (la prochaine, sinon la dernière). Sans réservation : pas d'aperçu. */
export function apercuModele(cave: Cave, type: TypeMessage, langue: Langue, modele: Modele, maintenant: Date, b?: Base): Promise<MessageRendu | null> {
  return avecCave(
    cave.id,
    async (tx) => {
      const aujourdhui = dateLocale(maintenant);
      const [x] = await tx
        .select({ r: reservations, nom: visiteurs.nom })
        .from(reservations)
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .orderBy(sql`${reservations.date} < ${aujourdhui}`, sql`abs(${reservations.date} - ${aujourdhui}::date)`, asc(reservations.heure))
        .limit(1);
      if (!x) return null;
      const [o] = await tx.select().from(offres).where(eq(offres.id, x.r.offreId));
      const textes = await lireTextes(tx, [o.id]);
      const titre = titresParLangue(textes);
      const lieu = lieuxParLangue(textes, cave);
      const options = await optionsParLangue(tx, textes, [x.r]);
      const montant = x.r.montantCentimes ?? 0;
      return rendreMessageVisiteur({
        type,
        langue,
        cave: { nom: cave.nom, telephone: cave.telephone, signature: cave.signature, email: !!cave.email },
        offreTitre: titre(o.id, langue),
        typeOffre: o.type,
        date: x.r.date,
        heure: x.r.heure,
        personnes: x.r.adultes + x.r.enfants,
        lieu: lieu(o, langue),
        infosPratiques: o.infosPratiques,
        modePrix: o.modePrix,
        montantCentimes: x.r.montantCentimes,
        options: options(x.r, langue),
        numero: x.r.numero,
        nom: x.nom,
        lien: lienPersonnel(adresseApp(), cave.slug, x.r.jeton),
        etat: etatLien(x.r, x.r.annulationGratuiteHeures, maintenant),
        details: type === "devis" ? { prixCentimes: x.r.prixDevisCentimes ?? Math.round(montant / Math.max(1, x.r.adultes + x.r.enfants)), montantCentimes: montant } : {},
        modele,
      });
    },
    b,
  );
}

export type ReglagesMessages = { modeles: { type: TypeMessage; langue: Langue; sujet: string; texte: string; perso: boolean }[] };

export function lireModeles(caveId: string, b?: Base): Promise<ReglagesMessages> {
  return avecCave(
    caveId,
    async (tx) => {
      const m = await tx.select().from(modelesMessages);
      const modeles = (Object.keys(MODELES_DEPART) as TypeMessage[]).flatMap((type) =>
        (Object.keys(MODELES_DEPART[type]) as Langue[]).map((langue) => {
          const perso = m.find((x) => x.type === type && x.langue === langue);
          return { type, langue, ...(perso ?? MODELES_DEPART[type][langue]), perso: !!perso };
        }),
      );
      return { modeles };
    },
    b,
  );
}

/** Les compteurs de la boîte d'envoi (réglages). Un client sans e-mail n'est pas un envoi raté : il se compte à part, une fois. */
export function compterEnvois(caveId: string, b?: Base): Promise<{ etats: Record<EtatEnvoi, number>; sansEmail: number }> {
  return avecCave(
    caveId,
    async (tx) => {
      const lignes = await tx.execute<{ etat: EtatEnvoi; n: number; sans_email: number }>(
        sql`select etat, count(*) filter (where sans_email is null)::int as n, count(distinct sans_email)::int as sans_email from (
          select m.etat, case when m.etat = 'bloque' and m.erreur = ${ERREUR_DE.sans_adresse} and v.email is null then r.visiteur_id end as sans_email
            from messages_visiteur m join reservations r on r.id = m.reservation_id join visiteurs v on v.id = r.visiteur_id
          union all select etat, null from messages_cave) m group by etat`,
      );
      const etats = { a_envoyer: 0, en_cours: 0, envoye: 0, simule: 0, bloque: 0, echec: 0 } as Record<EtatEnvoi, number>;
      for (const l of lignes.rows) etats[l.etat] = l.n;
      return { etats, sansEmail: lignes.rows.reduce((n, l) => n + l.sans_email, 0) };
    },
    b,
  );
}

/* ---------- Écrire les réglages (E4.4, E4.6) ---------- */

export class ReglageRefuse extends Error {}

/** Le texte de la cave, s'il y en a un. Verrou sur la cave : un texte de départ n'a pas de ligne à verrouiller. */
async function modeleVerrouille(tx: Transaction, caveId: string, type: TypeMessage, langue: Langue) {
  await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, caveId)).for("no key update");
  const [perso] = await tx.select().from(modelesMessages).where(and(eq(modelesMessages.type, type), eq(modelesMessages.langue, langue)));
  return perso;
}

/** `version` : l'empreinte affichée par le formulaire, refusée si le texte a changé depuis. Rend la nouvelle. */
export function enregistrerModele(caveId: string, type: TypeMessage, langue: Langue, m: Modele, b?: Base, version?: string): Promise<string> {
  const sujet = m.sujet.trim();
  const texte = m.texte.trim();
  if (!sujet || !texte) return Promise.reject(new ReglageRefuse("Le sujet et le texte ne peuvent pas être vides."));
  if (!MODELES_DEPART[type]?.[langue]) return Promise.reject(new ReglageRefuse("Ce message n'existe pas."));
  return avecCave(
    caveId,
    async (tx) => {
      const avant = (await modeleVerrouille(tx, caveId, type, langue)) ?? MODELES_DEPART[type][langue];
      if (version !== undefined && version !== empreinteModele(avant)) throw new ReglagePerime();
      await tx
        .insert(modelesMessages)
        .values({ caveId, type, langue, sujet, texte })
        .onConflictDoUpdate({ target: [modelesMessages.caveId, modelesMessages.type, modelesMessages.langue], set: { sujet, texte, modifieLe: new Date() } });
      return empreinteModele({ sujet, texte });
    },
    b,
  );
}

export function retablirModele(caveId: string, type: TypeMessage, langue: Langue, b?: Base, version?: string): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const perso = await modeleVerrouille(tx, caveId, type, langue);
      // Déjà revenu au texte de départ (double toucher, collègue) : rien à effacer, donc rien à refuser.
      if (!perso) return;
      if (version !== undefined && version !== empreinteModele(perso)) throw new ReglagePerime();
      await tx.delete(modelesMessages).where(and(eq(modelesMessages.type, type), eq(modelesMessages.langue, langue)));
    },
    b,
  );
}

/** `version` : l'empreinte affichée par le formulaire, refusée si ces réglages ont changé depuis. Rend la nouvelle. */
export function enregistrerReglagesMessages(
  caveId: string,
  s: { email: string; telephone: string; signature: string; alertes: TypeAlerte[]; bilanDuMois?: boolean; lienAvisGoogle?: string },
  b?: Base,
  version?: string,
): Promise<string> {
  const telephone = refusTelephoneCave(s.telephone);
  if (telephone) return Promise.reject(new ReglageRefuse(telephone));
  const email = s.email.trim().toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.reject(new ReglageRefuse("Cette adresse e-mail n'est pas valable."));
  // E7.5 — Le lien d'avis : une adresse https, ou rien (pas d'invitation).
  const avis = s.lienAvisGoogle === undefined ? undefined : s.lienAvisGoogle.trim() ? lienAvisValide(s.lienAvisGoogle) : "";
  if (avis === null) return Promise.reject(new ReglageRefuse(MESSAGE_LIEN_AVIS));
  return avecCave(
    caveId,
    async (tx) => {
      const [avant] = await tx.select().from(caves).where(eq(caves.id, caveId)).for("no key update");
      if (version !== undefined && version !== empreinteMessages(avant)) throw new ReglagePerime();
      const [apres] = await tx
        .update(caves)
        .set({ email: email || null, telephone: s.telephone.trim() || null, signature: s.signature.trim(), alertes: s.alertes, bilanDuMois: s.bilanDuMois, ...(avis !== undefined && { lienAvisGoogle: avis }) })
        .where(eq(caves.id, caveId))
        .returning();
      // E4.8 — Bilan arrêté : celui qui attendait un nouvel essai ne part plus.
      if (s.bilanDuMois === false) await tx.delete(messagesCave).where(and(eq(messagesCave.type, "bilan"), inArray(messagesCave.etat, ["a_envoyer", "echec"])));
      return empreinteMessages(apres);
    },
    b,
  );
}

/* ---------- Tâche du soir, toutes les caves ---------- */

/** Vercel Cron, une fois par jour (D-064) : prépare et envoie pour chaque cave. Une cave en erreur n'arrête pas les autres. */
export function soirPourToutes(o: OptionsEnvoi, b?: Base) {
  return pourChaqueCave(async (cave, bilan) => {
    await preparerSoir(cave, o.maintenant, b);
    // E4.8 — Un bilan en panne ne retient ni les rappels ni les alertes.
    try {
      await preparerBilan(cave, o.maintenant, b);
    } catch (e) {
      console.error(`Bilan du mois : préparation impossible pour la cave ${cave.slug}.`, e);
      bilan.echec++;
      bilan.alertes.push(`${cave.nom} — bilan du mois pas préparé`);
    }
    const compte = await envoyerPourCave(cave, o, b);
    bilan.echec += compte.echec;
    return compte.envoye;
  }, b);
}

/** Pour `after()` : la cave par son id, puis ses envois. */
export async function envoyerPourCaveId(caveId: string, o: OptionsEnvoi, b?: Base) {
  const [cave] = await sansCave((tx) => tx.select().from(caves).where(eq(caves.id, caveId)), b);
  if (cave) await envoyerPourCave(cave, o, b);
}

