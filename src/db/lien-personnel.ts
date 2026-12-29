/**
 * E4.3 — Le lien personnel du visiteur : voir sa réservation, changer d'heure le même jour,
 * annuler dans les conditions de l'offre, accepter un prix. Sans compte : le jeton (64 caractères
 * au hasard) est la clé, et il ne vaut que dans la cave de l'adresse (cloisonnement).
 */
import { and, asc, eq } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction } from "./client";
import { contexteDe, lireDisponibilites } from "./calendrier";
import { actualiserAgendas } from "./agendas";
import { DELAI_CREATION_MS } from "@/domaine/agendas/choix";
import { alerterCave, prevenuDeFermeture } from "./notifications";
import { abandonnerEnAttente, payeDe, rembourserALAnnulation } from "./argent";
import type { Cave } from "./offres";
import { lieuDans, optionsReserveesDans, textesEnFrancais } from "@/domaine/offres/regles";
import { accepterDevis, modifierReservation, noter, parJeton, prevenir, SaisieReservationRefusee } from "./reservations";
import { caves, offreOptions, offreTextes, offres, journal, reservations } from "./schema";
import { creneauxDuJour } from "@/domaine/calendrier/regles";
import { etatLien, type EtatLien, type PayeVisiteur } from "@/domaine/notifications/regles";
import { LANGUE_DE_SAISIE, type Langue, type TypeOffre } from "@/domaine/offres/choix";
import { MOTIF_ERREUR, MOTIF_VISITEUR, type EtatDevis, type OptionReservee, type StatutReservation } from "@/domaine/reservations/regles";

export type ReservationVisiteur = {
  id: string;
  numero: number;
  date: string;
  heure: string;
  personnes: number;
  langue: Langue;
  statut: StatutReservation;
  /** Une demande refusée ou retirée avant d'être confirmée. */
  jamaisConfirmee: boolean;
  /** La cave l'a écartée comme doublon ou erreur de saisie, sans prévenir le visiteur (D-068). */
  ecarteeParErreur: boolean;
  /** E2.4 — La cave ferme ce jour-là et le lui a dit. */
  prevenuFerme: boolean;
  devis: EtatDevis | null;
  montantCentimes: number | null;
  /** Les options prises (E1.5), dans la langue affichée. */
  options: { nom: string; quantite: number }[];
  prixDevisCentimes: number | null;
  offreTitre: string | null;
  typeOffre: TypeOffre;
  lieu: string;
  lieuEnFrancais: boolean;
  /** Accès, parking (E1.6), en français seulement. */
  infosPratiques: string;
  dureeMinutes: number | null;
  annulationGratuiteHeures: number;
  etat: EtatLien;
  /** E8 — Payé en ligne (remboursements déduits), versé en tout, et par quel moyen. */
  paye: PayeVisiteur;
  /** Les autres heures libres le même jour, pour le même nombre de personnes (si l'état le permet). */
  autresHeures: { heure: string; restantes: number }[];
};

/** Les heures où le visiteur peut passer : créneau ouvert (délai minimum compris), assez de places. */
async function heuresLibres(tx: Transaction, cave: Cave, r: typeof reservations.$inferSelect, maintenant: Date) {
  const dispo = await lireDisponibilites(tx, r.id, r.date);
  const toutes = await tx
    .select({ id: offres.id, statut: offres.statut, archiveeLe: offres.archiveeLe, personnesMax: offres.personnesMax, dureeMinutes: offres.dureeMinutes, delaiMinHeures: offres.delaiMinHeures, modeDisponibilite: offres.modeDisponibilite })
    .from(offres);
  const o = toutes.find((x) => x.id === r.offreId);
  if (!o || o.modeDisponibilite === "sur_demande") return [];
  const n = r.adultes + r.enfants;
  return creneauxDuJour(o, r.date, toutes, dispo, contexteDe(cave, maintenant))
    .filter((c) => c.heure !== r.heure && !c.horsGrille && c.etat === "ouvert" && c.restantes >= n)
    .map((c) => ({ heure: c.heure, restantes: c.restantes }));
}

export function lireParJeton(cave: Cave, jeton: string, maintenant: Date, b?: Base, langueAffichage?: Langue): Promise<ReservationVisiteur | null> {
  return avecCave(
    cave.id,
    async (tx) => {
      const r = await parJeton(tx, jeton);
      if (!r) return null;
      const [o] = await tx.select().from(offres).where(eq(offres.id, r.offreId));
      const langue = langueAffichage ?? r.langue;
      const [t] = await tx
        .select()
        .from(offreTextes)
        .where(and(eq(offreTextes.offreId, r.offreId), eq(offreTextes.langue, langue)));
      const prises = r.options as OptionReservee[];
      const options = prises.length ? await tx.select().from(offreOptions).where(eq(offreOptions.offreId, r.offreId)).orderBy(asc(offreOptions.position)) : [];
      const etat = etatLien(r, r.annulationGratuiteHeures, maintenant);
      const [{ prevenuFerme }] = await tx.select({ prevenuFerme: prevenuDeFermeture }).from(reservations).where(eq(reservations.id, r.id));
      const [refus] =
        etat === "annulee"
          ? await tx.select({ id: journal.id }).from(journal).where(and(eq(journal.objet, "reservation"), eq(journal.objetId, r.id), eq(journal.action, "refusee"))).limit(1)
          : [];
      return {
        id: r.id,
        numero: r.numero,
        date: r.date,
        heure: r.heure,
        personnes: r.adultes + r.enfants,
        langue: r.langue,
        statut: r.statut,
        jamaisConfirmee: !!refus,
        ecarteeParErreur: r.motifAnnulation === MOTIF_ERREUR,
        prevenuFerme,
        devis: r.devis,
        montantCentimes: r.montantCentimes,
        options: optionsReserveesDans({ options, textes: t ? [t] : [] }, prises, langue),
        prixDevisCentimes: r.prixDevisCentimes,
        offreTitre: t && (t.etat === "relu" || langue === LANGUE_DE_SAISIE) ? t.titre : null,
        typeOffre: o.type,
        lieu: lieuDans({ lieu: o.lieu, textes: t ? [t] : [] }, langue, cave.adresse),
        lieuEnFrancais: textesEnFrancais(t, langue, 0, o.lieu, cave.adresse).lieu,
        infosPratiques: o.infosPratiques.trim(),
        dureeMinutes: o.dureeMinutes ?? cave.offreDureeMinutesDefaut,
        annulationGratuiteHeures: r.annulationGratuiteHeures,
        etat,
        paye: await payeDe(tx, r.id).then((p) => ({ centimes: p.centimes, verse: p.verse, moyen: p.moyen })),
        autresHeures: etat === "modifiable" ? await heuresLibres(tx, cave, r, maintenant) : [],
      };
    },
    b,
  );
}

const refuser = (): never => {
  throw new SaisieReservationRefusee("Action impossible");
};

/** Le visiteur annule : possible tant que l'annulation gratuite court, ou pour une demande pas encore confirmée. */
export function annulerParVisiteur(cave: Cave, jeton: string, maintenant: Date, b?: Base): Promise<void> {
  return avecCave(
    cave.id,
    async (tx) => {
      const r = (await parJeton(tx, jeton, true)) ?? refuser();
      const etat = etatLien(r, r.annulationGratuiteHeures, maintenant);
      if (etat !== "modifiable" && etat !== "attente" && etat !== "devis") refuser();
      await tx.update(reservations).set({ statut: "annulee_visiteur", motifAnnulation: MOTIF_VISITEUR, modifieeLe: maintenant }).where(eq(reservations.id, r.id));
      // E8.3 — Dans le délai d'annulation gratuite : remboursé sans que la cave touche à rien.
      await abandonnerEnAttente(tx, r.id);
      const rembourse = await rembourserALAnnulation(tx, cave, r, "visiteur", maintenant);
      await noter(tx, cave.id, "reservation", r.id, r.statut === "demandee" ? "refusee" : "annulee", { motif: MOTIF_VISITEUR, lien: true, ...(rembourse && { rembourseCentimes: rembourse.rembourseCentimes }) }, "visiteur");
      await prevenir(tx, cave.id, r, "annulation", { motif: MOTIF_VISITEUR, ...(r.statut === "demandee" && { retrait: true }), ...rembourse });
      await alerterCave(tx, cave.id, r.id, "annulation");
    },
    b,
  );
}

/** Le visiteur change d'heure le même jour, vers une heure libre. */
export async function changerHeureParVisiteur(cave: Cave, jeton: string, heure: string, maintenant: Date, b?: Base): Promise<void> {
  // E2.6 — Les agendas reliés périmés sont relus avant de vérifier que l'heure est libre.
  await actualiserAgendas(cave, maintenant, DELAI_CREATION_MS, b);
  await modifierReservation(cave, jeton, { parVisiteur: true, heure }, maintenant, b, "deplacee");
}

/** E3.8 — Le visiteur accepte le prix proposé par la cave. */
export async function accepterPrixParVisiteur(cave: Cave, jeton: string, maintenant: Date, b?: Base): Promise<void> {
  const r = await lireParJeton(cave, jeton, maintenant, b);
  if (!r || r.etat !== "devis") refuser();
  const { id } = (await avecCave(cave.id, (tx) => parJeton(tx, jeton), b)) ?? refuser();
  await accepterDevis(cave.id, id, b);
  await avecCave(cave.id, (tx) => alerterCave(tx, cave.id, id, "nouvelle"), b);
}

/** Pour un lien indisponible, seule la langue est nécessaire. */
export async function langueDuLien(slug: string, jeton: string, b?: Base) {
  const [cave] = await sansCave(tx => tx.select({ id: caves.id }).from(caves).where(eq(caves.slug, slug)), b);
  if (!cave) return null;
  return avecCave(cave.id, async tx => {
    const [r] = await tx.select({ langue: reservations.langue }).from(reservations).where(eq(reservations.jeton, jeton));
    return r?.langue ?? null;
  }, b);
}
