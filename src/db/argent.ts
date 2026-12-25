/**
 * E8 — Les mouvements d'argent d'une réservation, dans la transaction de l'action qui les cause.
 * Sans dépendance vers les réservations : celles-ci l'appellent à l'annulation (E8.3).
 */
import { and, asc, eq } from "drizzle-orm";
import type { Transaction } from "./client";
import { paiements } from "./schema";
import { prestatairePour, referenceSimulee, type CaveAPayer } from "@/connecteurs/paiement/prestataire";
import { cibleStripe, payeNet, remboursementPrevu, verseEnLigne } from "@/domaine/paiement/regles";
import { instantDepuis } from "@/domaine/calendrier/heure";

/** Ce que le visiteur a payé en ligne, remboursements déduits (`verse` : sans les déduire), et le moyen du dernier encaissement. */
export async function payeDe(tx: Transaction, reservationId: string) {
  const ms = await tx.select().from(paiements).where(eq(paiements.reservationId, reservationId)).orderBy(asc(paiements.creeLe));
  const encaisse = ms.filter((m) => m.sens === "encaissement" && m.etat === "reussi");
  return { centimes: payeNet(ms), verse: verseEnLigne(ms), moyen: encaisse.at(-1)?.moyen ?? null, reference: encaisse.at(-1)?.reference ?? "", fournisseur: encaisse.at(-1)?.fournisseur ?? null, cible: cibleStripe(ms) };
}

type CaveDuPaiement = CaveAPayer & { id: string };

/**
 * Un remboursement, noté dans la transaction de l'action. La simulation répond tout de suite (réussi).
 * Avec Stripe, la ligne attend (« en_attente ») et part chez Stripe juste après, hors transaction
 * (`executerRemboursements`, D-057) ; elle compte déjà comme remboursée, pour ne jamais rembourser deux fois.
 * Le remboursement suit le prestataire de l'encaissement, pas celui du jour.
 */
export async function rembourserDans(tx: Transaction, cave: CaveDuPaiement, reservationId: string, montantCentimes: number, motif: string, maintenant: Date) {
  if (montantCentimes <= 0) return null;
  const p = await payeDe(tx, reservationId);
  if (!cave.demonstration && p.fournisseur === "simulation") return null;
  const parStripe = p.fournisseur === "stripe" || (p.fournisseur === null && prestatairePour(cave).nom === "stripe");
  const [remboursement] = await tx.insert(paiements).values({
    caveId: cave.id,
    reservationId,
    sens: "remboursement",
    etat: parStripe ? "en_attente" : "reussi",
    montantCentimes,
    moyen: p.moyen,
    fournisseur: parStripe ? "stripe" : "simulation",
    reference: parStripe ? "" : referenceSimulee("sim_re"),
    cible: parStripe ? p.cible : "",
    motif,
    regleLe: parStripe ? null : maintenant,
  }).returning({ remboursementId: paiements.id, rembourseCentimes: paiements.montantCentimes });
  return remboursement;
}

/**
 * E8.3 — À l'annulation, le remboursement prévu part sans intervention de la cave :
 * intégral si la cave annule, selon le délai d'annulation gratuite si c'est le visiteur.
 */
export async function rembourserALAnnulation(
  tx: Transaction,
  cave: CaveDuPaiement,
  r: { id: string; date: string; heure: string; annulationGratuiteHeures: number },
  par: "cave" | "visiteur",
  maintenant: Date,
) {
  const { centimes } = await payeDe(tx, r.id);
  if (centimes <= 0) return null;
  const debut = instantDepuis(r.date, r.heure) ?? maintenant;
  const montant = remboursementPrevu({ paye: centimes, par, heuresAvant: (debut.getTime() - maintenant.getTime()) / 3_600_000, annulationGratuiteHeures: r.annulationGratuiteHeures });
  return rembourserDans(tx, cave, r.id, montant, par === "cave" ? "Annulation par la cave" : "Annulation dans le délai", maintenant);
}

/** Les encaissements en attente d'une réservation tombent (délai dépassé, réservation annulée). Jamais un remboursement en route. */
export async function abandonnerEnAttente(tx: Transaction, reservationId: string) {
  await tx
    .update(paiements)
    .set({ etat: "annule" })
    .where(and(eq(paiements.reservationId, reservationId), eq(paiements.sens, "encaissement"), eq(paiements.etat, "en_attente")));
}
