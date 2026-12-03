/**
 * E8 — Payer, rembourser, relever. Tout passe par `avecCave()` : une cave ne voit jamais l'argent d'une autre.
 * En mode essai (D-079), le prestataire est simulé : aucun argent ne bouge, et la page de paiement le dit.
 */
import { and, asc, eq, lt, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction } from "./client";
import type { Cave } from "./offres";
import { abandonnerEnAttente, payeDe, rembourserDans } from "./argent";
import { creneauVise, noter, prevenir, SaisieReservationRefusee } from "./reservations";
import { alerterCave } from "./notifications";
import { caves, offreTextes, offres, paiements, reservations, visiteurs } from "./schema";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import type { MoyenPaiement } from "@/domaine/paiement/choix";
import { MESSAGES_PAIEMENT, moisValide, remboursementPermis, type LigneReleve } from "@/domaine/paiement/regles";
import { verifierPlace } from "@/domaine/reservations/regles";

const estJeton = (j: string) => /^[0-9a-f]{64}$/.test(j);
const MOTIF_EXPIRE = "Paiement non reçu à temps";

async function parJeton(tx: Transaction, jeton: string) {
  if (!estJeton(jeton)) return null;
  const [r] = await tx.select().from(reservations).where(eq(reservations.jeton, jeton)).for("update");
  return r ?? null;
}

export type PaiementVisiteur = {
  etat: "a_payer" | "payee" | "expiree";
  numero: number;
  date: string;
  heure: string;
  personnes: number;
  langue: Langue;
  offreTitre: string | null;
  totalCentimes: number;
  aPayerCentimes: number;
  tenueJusquAu: Date | null;
};

/** La page de paiement du visiteur : ce qu'il paie, et s'il est encore temps. */
export function lirePaiementVisiteur(cave: Cave, jeton: string, maintenant: Date, b?: Base): Promise<PaiementVisiteur | null> {
  return avecCave(
    cave.id,
    async (tx) => {
      if (!estJeton(jeton)) return null;
      const [r] = await tx.select().from(reservations).where(eq(reservations.jeton, jeton));
      if (!r) return null;
      const [p] = await tx
        .select()
        .from(paiements)
        .where(and(eq(paiements.reservationId, r.id), eq(paiements.sens, "encaissement")))
        .orderBy(asc(paiements.creeLe));
      if (!p) return null;
      const [t] = await tx
        .select()
        .from(offreTextes)
        .where(and(eq(offreTextes.offreId, r.offreId), eq(offreTextes.langue, r.langue)));
      const etat = r.statut === "a_payer" ? (r.tenueJusquAu && r.tenueJusquAu < maintenant ? "expiree" : "a_payer") : p.etat === "reussi" ? "payee" : "expiree";
      return {
        etat,
        numero: r.numero,
        date: r.date,
        heure: r.heure,
        personnes: r.adultes + r.enfants,
        langue: r.langue,
        offreTitre: t && (t.etat === "relu" || r.langue === LANGUE_DE_SAISIE) ? t.titre : null,
        totalCentimes: r.montantCentimes ?? 0,
        aPayerCentimes: p.montantCentimes,
        tenueJusquAu: r.tenueJusquAu,
      };
    },
    b,
  );
}

/**
 * Le prestataire confirme le paiement (en simulation : le visiteur touche TWINT ou Carte).
 * Dans le délai, ou après s'il reste la place : confirmée, reçu et alerte. Sinon : rien n'est débité, les places sont rendues.
 */
export function confirmerPaiement(cave: Cave, jeton: string, moyen: MoyenPaiement, maintenant: Date, b?: Base): Promise<"payee" | "expiree"> {
  return avecCave(
    cave.id,
    async (tx) => {
      const r = await parJeton(tx, jeton);
      if (!r) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      if (r.statut !== "a_payer") {
        if ((await payeDe(tx, r.id)).centimes > 0) return "payee";
        throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.expire);
      }
      const [p] = await tx
        .select()
        .from(paiements)
        .where(and(eq(paiements.reservationId, r.id), eq(paiements.sens, "encaissement"), eq(paiements.etat, "en_attente")));
      if (!p) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      if (r.tenueJusquAu && r.tenueJusquAu < maintenant) {
        // Délai passé : la place n'est plus tenue. On encaisse seulement si le créneau en a encore.
        const [o] = await tx.select().from(offres).where(eq(offres.id, r.offreId));
        const c = await creneauVise(tx, cave, o, r.date, r.heure, maintenant, r.id);
        if (!c || verifierPlace(c, r.adultes + r.enfants, false)) {
          await liberer(tx, cave.id, r.id, maintenant);
          return "expiree";
        }
      }
      await tx.update(paiements).set({ etat: "reussi", moyen, regleLe: maintenant }).where(eq(paiements.id, p.id));
      await tx.update(reservations).set({ statut: "confirmee", tenueJusquAu: null, modifieeLe: maintenant }).where(eq(reservations.id, r.id));
      await noter(tx, cave.id, "reservation", r.id, "payee", { montantCentimes: p.montantCentimes, moyen }, "visiteur");
      // E8.5 — Le reçu tient dans la confirmation (montant payé, moyen, solde éventuel).
      await prevenir(tx, cave.id, r, "confirmation");
      await alerterCave(tx, cave.id, r.id, "nouvelle");
      return "payee";
    },
    b,
  );
}

async function liberer(tx: Transaction, caveId: string, reservationId: string, maintenant: Date) {
  await abandonnerEnAttente(tx, reservationId);
  await tx.update(reservations).set({ statut: "annulee_visiteur", motifAnnulation: MOTIF_EXPIRE, tenueJusquAu: null, modifieeLe: maintenant }).where(eq(reservations.id, reservationId));
  await noter(tx, caveId, "reservation", reservationId, "annulee", { motif: MOTIF_EXPIRE }, "visiteur");
}

/** La tâche du soir : les paiements jamais faits rendent leurs places pour de bon (elles ne comptaient déjà plus). */
export function libererPaiementsExpires(cave: Cave, maintenant: Date, b?: Base): Promise<number> {
  return avecCave(
    cave.id,
    async (tx) => {
      const expirees = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(and(eq(reservations.statut, "a_payer"), lt(reservations.tenueJusquAu, maintenant)));
      for (const r of expirees) await liberer(tx, cave.id, r.id, maintenant);
      return expirees.length;
    },
    b,
  );
}

/** Pour la tâche du soir : toutes les caves, l'une après l'autre ; une cave en erreur n'arrête pas les autres. */
export async function libererPourToutes(maintenant: Date, b?: Base): Promise<number> {
  const toutes = await sansCave((tx) => tx.select().from(caves), b);
  let n = 0;
  for (const c of toutes) n += await libererPaiementsExpires(c, maintenant, b).catch((e) => (console.error("Paiements expirés : échec pour une cave.", e), 0));
  return n;
}

/** E8.4 — La cave rembourse, en tout ou en partie. Le visiteur reçoit un message dans sa langue. */
export function rembourserManuellement(cave: Cave, id: string, montantCentimes: number, motif: string, maintenant: Date, b?: Base): Promise<void> {
  return avecCave(
    cave.id,
    async (tx) => {
      const [r] = await tx.select().from(reservations).where(eq(reservations.id, id)).for("update");
      if (!r) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      const { centimes } = await payeDe(tx, id);
      if (centimes <= 0) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.rien);
      if (!remboursementPermis(montantCentimes, centimes)) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.montant);
      await rembourserDans(tx, cave, id, montantCentimes, motif.trim() || "Remboursement par la cave", maintenant);
      await noter(tx, cave.id, "reservation", id, "remboursee", { montantCentimes, motif: motif.trim() });
      await prevenir(tx, cave.id, r, "remboursement", { montantCentimes });
    },
    b,
  );
}

export type MouvementEnBase = typeof paiements.$inferSelect;

/** Les mouvements d'une réservation, pour sa fiche. */
export function paiementsDe(caveId: string, reservationId: string, b?: Base): Promise<MouvementEnBase[]> {
  return avecCave(caveId, (tx) => tx.select().from(paiements).where(eq(paiements.reservationId, reservationId)).orderBy(asc(paiements.creeLe)), b);
}

/** E8.5 — Le relevé d'un mois (« 2026-12 », à l'heure de la cave) : les mouvements réussis, dans l'ordre. */
export function lireReleve(caveId: string, mois: string, b?: Base): Promise<LigneReleve[]> {
  if (!moisValide(mois)) return Promise.resolve([]);
  return avecCave(
    caveId,
    async (tx) => {
      const lignes = await tx
        .select({ p: paiements, numero: reservations.numero, nom: visiteurs.nom, offreId: reservations.offreId })
        .from(paiements)
        .innerJoin(reservations, eq(reservations.id, paiements.reservationId))
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(and(eq(paiements.etat, "reussi"), sql`to_char(${paiements.regleLe} at time zone 'Europe/Zurich', 'YYYY-MM') = ${mois}`))
        .orderBy(asc(paiements.regleLe));
      const titres = await tx.select({ id: offreTextes.offreId, titre: offreTextes.titre }).from(offreTextes).where(eq(offreTextes.langue, LANGUE_DE_SAISIE));
      return lignes.map((l) => ({
        le: l.p.regleLe!,
        sens: l.p.sens,
        montantCentimes: l.p.montantCentimes,
        moyen: l.p.moyen,
        numero: l.numero,
        nom: l.nom,
        offre: titres.find((t) => t.id === l.offreId)?.titre ?? "",
        reference: l.p.reference,
      }));
    },
    b,
  );
}
