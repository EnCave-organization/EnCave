/**
 * E8 — Les mouvements d'argent d'une réservation, dans la transaction de l'action qui les cause.
 * Sans dépendance vers les réservations : celles-ci l'appellent à l'annulation (E8.3).
 */
import { and, eq } from "drizzle-orm";
import type { Transaction } from "./client";
import { paiements } from "./schema";
import { prestatairePour } from "@/connecteurs/paiement/prestataire";
import { payeNet, remboursementPrevu } from "@/domaine/paiement/regles";
import { instantDepuis } from "@/domaine/calendrier/heure";

/** Ce que le visiteur a payé en ligne, remboursements déduits, et le moyen du dernier encaissement. */
export async function payeDe(tx: Transaction, reservationId: string) {
  const ms = await tx.select().from(paiements).where(eq(paiements.reservationId, reservationId));
  const encaisse = ms.filter((m) => m.sens === "encaissement" && m.etat === "reussi");
  return { centimes: payeNet(ms), moyen: encaisse.at(-1)?.moyen ?? null, reference: encaisse.at(-1)?.reference ?? "", fournisseur: encaisse.at(-1)?.fournisseur ?? null };
}

/** Un remboursement par le prestataire, noté réussi (la simulation répond tout de suite). */
export async function rembourserDans(
  tx: Transaction,
  cave: { id: string; paiementCompte: string | null },
  reservationId: string,
  montantCentimes: number,
  motif: string,
  maintenant: Date,
): Promise<number> {
  if (montantCentimes <= 0) return 0;
  const p = await payeDe(tx, reservationId);
  const prestataire = prestatairePour(cave);
  const { reference } = prestataire.rembourser({ referenceEncaissement: p.reference, montantCentimes });
  await tx.insert(paiements).values({
    caveId: cave.id,
    reservationId,
    sens: "remboursement",
    etat: "reussi",
    montantCentimes,
    moyen: p.moyen,
    fournisseur: prestataire.nom,
    reference,
    motif,
    regleLe: maintenant,
  });
  return montantCentimes;
}

/**
 * E8.3 — À l'annulation, le remboursement prévu part sans intervention de la cave :
 * intégral si la cave annule, selon le délai d'annulation gratuite si c'est le visiteur.
 */
export async function rembourserALAnnulation(
  tx: Transaction,
  cave: { id: string; paiementCompte: string | null },
  r: { id: string; date: string; heure: string },
  par: "cave" | "visiteur",
  annulationGratuiteHeures: number,
  maintenant: Date,
): Promise<number> {
  const { centimes } = await payeDe(tx, r.id);
  if (centimes <= 0) return 0;
  const debut = instantDepuis(r.date, r.heure) ?? maintenant;
  const montant = remboursementPrevu({ paye: centimes, par, heuresAvant: (debut.getTime() - maintenant.getTime()) / 3_600_000, annulationGratuiteHeures });
  return rembourserDans(tx, cave, r.id, montant, par === "cave" ? "Annulation par la cave" : "Annulation dans le délai", maintenant);
}

/** Les paiements en attente d'une réservation tombent (délai dépassé, réservation annulée). */
export async function abandonnerEnAttente(tx: Transaction, reservationId: string) {
  await tx.update(paiements).set({ etat: "annule" }).where(and(eq(paiements.reservationId, reservationId), eq(paiements.etat, "en_attente")));
}
