/**
 * E8 — Payer, rembourser, relever. Tout passe par `avecCave()` : une cave ne voit jamais l'argent d'une autre.
 * En mode essai (D-079), le prestataire est simulé : aucun argent ne bouge, et la page de paiement le dit.
 */
import { and, asc, desc, eq, lt, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction } from "./client";
import { pourChaqueCave, type Bilan } from "./soir";
import type { Cave } from "./offres";
import { abandonnerEnAttente, payeDe, rembourserDans } from "./argent";
import { creneauVise, estJeton, noter, parJeton, prevenir, SaisieReservationRefusee } from "./reservations";
import { alerterCave } from "./notifications";
import { caves, demandes, journal, messagesVisiteur, offreTextes, offres, paiements, reservations, visiteurs } from "./schema";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import type { MoyenPaiement } from "@/domaine/paiement/choix";
import { MESSAGES_PAIEMENT, moisValide, remboursementPermis, SESSION_MINUTES, type LigneReleve } from "@/domaine/paiement/regles";
import { verifierPlace } from "@/domaine/reservations/regles";
import { compteDuMode, configPaiement, enLigneDisponible, prestatairePour } from "@/connecteurs/paiement/prestataire";
import * as stripeReel from "@/connecteurs/paiement/stripe";
import type { FournisseurPaiement } from "@/domaine/paiement/choix";

/** Les appels à Stripe dont ce fichier a besoin. Les tests les remplacent ; rien d'autre ne parle à Stripe ici. */
export type PorteStripe = Pick<typeof stripeReel, "creerSession" | "lireSession" | "rembourser">;
const STRIPE: PorteStripe = stripeReel;

const MOTIF_EXPIRE = "Paiement non reçu à temps";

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
  /** Le prestataire de cet encaissement : la simulation ou Stripe (fixé à la réservation). */
  fournisseur: FournisseurPaiement;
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
      // Payé trop tard, sans place (Stripe, D-083) : l'argent est rendu, la réservation n'existe plus.
      const tropTard = r.statut === "annulee_visiteur" && r.motifAnnulation === MOTIF_EXPIRE;
      const etat = r.statut === "a_payer" ? (r.tenueJusquAu && r.tenueJusquAu < maintenant ? "expiree" : "a_payer") : p.etat === "reussi" && !tropTard ? "payee" : "expiree";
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
        fournisseur: p.fournisseur,
      };
    },
    b,
  );
}

/**
 * La simulation confirme le paiement : le visiteur touche TWINT ou Carte sur la page d'EnCave.
 * Dans le délai, ou après s'il reste la place : confirmée, reçu et alerte. Sinon : rien n'est débité, les places sont rendues.
 * Seulement pour un encaissement simulé : un paiement Stripe ne se confirme que par Stripe.
 */
export async function confirmerPaiement(cave: Cave, jeton: string, moyen: MoyenPaiement, maintenant: Date, b?: Base): Promise<"payee" | "expiree"> {
  if (!cave.demonstration || configPaiement().mode === "reel") throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
  return avecCave(
    cave.id,
    async (tx) => {
      const r = await parJeton(tx, jeton, true);
      if (!r) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      if (r.statut !== "a_payer") {
        if ((await payeDe(tx, r.id)).centimes > 0) return "payee";
        throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.expire);
      }
      const [p] = await tx
        .select()
        .from(paiements)
        .where(and(eq(paiements.reservationId, r.id), eq(paiements.sens, "encaissement"), eq(paiements.etat, "en_attente"), eq(paiements.fournisseur, "simulation")));
      if (!p) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      if (!(await placeEncore(tx, cave, r, maintenant))) {
        await liberer(tx, cave.id, r.id, maintenant);
        return "expiree";
      }
      await encaisser(tx, cave.id, r, p.id, { moyen, reference: p.reference }, maintenant);
      return "payee";
    },
    b,
  );
}

type Reservation = typeof reservations.$inferSelect;

/** Dans le délai, la place est tenue. Après, on encaisse seulement si le créneau en a encore. */
async function placeEncore(tx: Transaction, cave: Cave, r: Reservation, maintenant: Date): Promise<boolean> {
  if (!r.tenueJusquAu || r.tenueJusquAu >= maintenant) return true;
  // Deux paiements tardifs au même instant : un seul à la fois compte les places de la cave (audit n° 3).
  await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, cave.id)).for("no key update");
  const [o] = await tx.select().from(offres).where(eq(offres.id, r.offreId));
  const c = await creneauVise(tx, cave, o, r.date, r.heure, maintenant, r.id);
  return !!c && !verifierPlace(c, r.adultes + r.enfants, false);
}

/** L'encaissement réussi : la réservation est confirmée, le visiteur reçoit sa confirmation (avec le reçu), la cave son alerte. */
async function encaisser(tx: Transaction, caveId: string, r: Reservation, paiementId: string, p: { moyen: MoyenPaiement | null; reference: string }, maintenant: Date) {
  const [ligne] = await tx.update(paiements).set({ etat: "reussi", moyen: p.moyen, reference: p.reference, regleLe: maintenant }).where(eq(paiements.id, paiementId)).returning();
  await tx.update(reservations).set({ statut: "confirmee", tenueJusquAu: null, modifieeLe: maintenant }).where(eq(reservations.id, r.id));
  await noter(tx, caveId, "reservation", r.id, "payee", { montantCentimes: ligne.montantCentimes, moyen: p.moyen }, "visiteur");
  // E8.5 — Le reçu tient dans la confirmation (montant payé, moyen, solde éventuel).
  await prevenir(tx, caveId, r, "confirmation");
  await alerterCave(tx, caveId, r.id, "nouvelle");
}

/* ---------- Stripe (D-083) ---------- */

export type OuverturePaiement = { url: string } | { refus: "introuvable" | "expiree" | "payee" };

/**
 * Le visiteur touche « Payer » : la page de paiement Stripe de la cave, en CHF, dans sa langue.
 * Une page encore ouverte est reprise (un second toucher ne crée pas un second paiement).
 * Les appels à Stripe se font hors transaction (D-057).
 */
export async function ouvrirPaiementStripe(
  cave: Cave,
  jeton: string,
  adresses: { succes: string; annulation: string },
  maintenant: Date,
  porte: PorteStripe = STRIPE,
  b?: Base,
): Promise<OuverturePaiement> {
  const lu = await avecCave(
    cave.id,
    async (tx) => {
      if (!estJeton(jeton)) return null;
      const [r] = await tx.select().from(reservations).where(eq(reservations.jeton, jeton));
      if (!r) return null;
      const [p] = await tx
        .select()
        .from(paiements)
        .where(and(eq(paiements.reservationId, r.id), eq(paiements.sens, "encaissement"), eq(paiements.fournisseur, "stripe")))
        .orderBy(desc(paiements.creeLe));
      if (!p) return null;
      const [t] = await tx.select({ titre: offreTextes.titre }).from(offreTextes).where(and(eq(offreTextes.offreId, r.offreId), eq(offreTextes.langue, LANGUE_DE_SAISIE)));
      return { r, p, titre: t?.titre ?? "" };
    },
    b,
  );
  if (!lu) return { refus: "introuvable" };
  const { r, p } = lu;
  if (p.etat === "reussi") return { refus: "payee" };
  if (r.statut !== "a_payer" || p.etat !== "en_attente" || (r.tenueJusquAu && r.tenueJusquAu < maintenant)) return { refus: "expiree" };
  if (!enLigneDisponible(cave)) return { refus: "introuvable" };
  const prestataire = prestatairePour(cave);
  if (prestataire.nom !== "stripe") return { refus: "introuvable" };
  if (p.reference.startsWith("cs_")) {
    const deja = await porte.lireSession(prestataire.compte, p.reference);
    if (deja.etat === "ouverte" && deja.url) return { url: deja.url };
    if (deja.etat === "payee" || deja.etat === "attente") return { url: adresses.succes.replace("{CHECKOUT_SESSION_ID}", deja.id) };
  }
  const session = await porte.creerSession({
    compte: prestataire.compte,
    montantCentimes: p.montantCentimes,
    description: [lu.titre, cave.nom].filter(Boolean).join(" · "),
    langue: r.langue,
    succes: adresses.succes,
    annulation: adresses.annulation,
    expireLe: new Date(maintenant.getTime() + SESSION_MINUTES * 60_000),
    paiementId: p.id,
    reservationId: r.id,
  });
  await avecCave(cave.id, (tx) => tx.update(paiements).set({ reference: session.id }).where(and(eq(paiements.id, p.id), eq(paiements.etat, "en_attente"))), b);
  if (!session.url) return { refus: "introuvable" };
  return { url: session.url };
}

export type IssueStripe = "payee" | "attente" | "expiree" | "rembourse" | "inconnu";

/**
 * Stripe dit qu'une page de paiement est payée (avis signé, ou retour du visiteur) : on relit la session chez Stripe,
 * puis on encaisse. Appelé deux fois pour le même paiement, le second ne fait rien.
 * Argent reçu sans place à donner (délai passé et créneau plein, réservation annulée entre-temps, second paiement) :
 * il est rendu en entier, tout de suite, et le visiteur en est prévenu.
 */
export async function confirmerPaiementStripe(compte: string, sessionId: string, maintenant: Date, porte: PorteStripe = STRIPE, b?: Base): Promise<{ issue: IssueStripe; caveId: string | null }> {
  const [cave] = await sansCave((tx) => tx.select().from(caves).where(eq(caves.paiementCompte, compte)), b);
  if (!cave || !compteDuMode(cave)) return { issue: "inconnu", caveId: null };
  const session = await porte.lireSession(compte, sessionId);
  if (session.etat !== "payee") return { issue: session.etat === "expiree" ? "expiree" : "attente", caveId: null };
  if (!session.paiementId || !session.paymentIntent || !/^[0-9a-f-]{36}$/.test(session.paiementId)) return { issue: "inconnu", caveId: null };
  const pi = session.paymentIntent;
  const issue = await avecCave(
    cave.id,
    async (tx): Promise<IssueStripe> => {
      // Même ordre que l’annulation et l’expiration : réservation avant paiement.
      const [ligne] = await tx.select({ r: reservations }).from(reservations)
        .innerJoin(paiements, eq(paiements.reservationId, reservations.id))
        .where(and(eq(paiements.id, session.paiementId!), eq(paiements.sens, "encaissement"), eq(paiements.fournisseur, "stripe")))
        .for("update", { of: reservations });
      if (!ligne) return "inconnu";
      const { r } = ligne;
      const [p] = await tx.select().from(paiements).where(eq(paiements.id, session.paiementId!)).for("update");
      if (!p) return "inconnu";
      // Stripe prévient deux fois (avis signé et retour du visiteur) : un paiement déjà noté ne s'écrit jamais deux fois (audit n° 1).
      const [deja] = await tx
        .select({ id: paiements.id })
        .from(paiements)
        .where(and(eq(paiements.reservationId, r.id), eq(paiements.sens, "encaissement"), eq(paiements.etat, "reussi"), eq(paiements.reference, pi)));
      if (deja) return r.statut === "confirmee" ? "payee" : "rembourse";
      const attendu = p.etat === "en_attente" && r.statut === "a_payer";
      if (attendu && (await placeEncore(tx, cave, r, maintenant))) {
        await encaisser(tx, cave.id, r, p.id, { moyen: session.moyen, reference: pi }, maintenant);
        return "payee";
      }
      // L'argent est arrivé, mais il n'y a plus rien à lui donner : on le note, puis on le rend.
      let encaissementId = p.id;
      if (attendu) {
        await tx.update(paiements).set({ etat: "reussi", moyen: session.moyen, reference: pi, regleLe: maintenant }).where(eq(paiements.id, p.id));
        await liberer(tx, cave.id, r.id, maintenant);
      } else {
        const [n] = await tx
          .insert(paiements)
          .values({ caveId: cave.id, reservationId: r.id, sens: "encaissement", etat: "reussi", montantCentimes: p.montantCentimes, moyen: session.moyen, fournisseur: "stripe", reference: pi, regleLe: maintenant })
          .returning({ id: paiements.id });
        encaissementId = n.id;
      }
      const [enc] = await tx.select().from(paiements).where(eq(paiements.id, encaissementId));
      const [remboursement] = await tx.insert(paiements).values({
        caveId: cave.id,
        reservationId: r.id,
        sens: "remboursement",
        etat: "en_attente",
        montantCentimes: enc.montantCentimes,
        moyen: session.moyen,
        fournisseur: "stripe",
        reference: "",
        cible: pi,
        motif: attendu ? MOTIF_EXPIRE : "Paiement reçu sans réservation à confirmer",
      }).returning({ remboursementId: paiements.id });
      await noter(tx, cave.id, "reservation", r.id, "remboursee", { montantCentimes: enc.montantCentimes, motif: "paiement sans place" }, "visiteur");
      await prevenir(tx, cave.id, r, "remboursement", { montantCentimes: enc.montantCentimes, ...remboursement });
      return "rembourse";
    },
    b,
  );
  return { issue, caveId: cave.id };
}

/**
 * Les remboursements Stripe notés par une action partent ici, hors transaction (D-057), juste après la réponse,
 * et sinon à la tâche du soir. La clé d'idempotence (la ligne EnCave) empêche Stripe de rembourser deux fois.
 */
export async function executerRemboursements(caveId: string, maintenant: Date, porte: PorteStripe = STRIPE, b?: Base, bilan?: Bilan): Promise<number> {
  const a = await avecCave(
    caveId,
    async (tx) => {
      const [cave] = await tx.select().from(caves).where(eq(caves.id, caveId));
      const enAttente = await tx
        .select()
        .from(paiements)
        .where(and(eq(paiements.sens, "remboursement"), eq(paiements.etat, "en_attente"), eq(paiements.fournisseur, "stripe")))
        .orderBy(asc(paiements.creeLe));
      const compte = cave && compteDuMode(cave);
      if (!compte && enAttente.length) {
        const deja = await tx.select({ id: journal.objetId }).from(journal).where(eq(journal.action, "remboursement_retenu"));
        const nouveaux = enAttente.filter(rb => !deja.some(j => j.id === rb.id));
        if (nouveaux.length) await tx.insert(journal).values(nouveaux.map(rb => ({
          caveId, objet: "paiement", objetId: rb.id, action: "remboursement_retenu",
          details: { reservationId: rb.reservationId, mode: configPaiement().mode, motif: "Compte Stripe indisponible dans ce mode" },
        })));
        return { compte: null, lignes: [] };
      }
      const lignes = [];
      for (const rb of enAttente) {
        // Le paiement visé est fixé à la création (audit n° 6) ; une ligne plus ancienne retrouve le dernier encaissement.
        if (rb.cible.startsWith("pi_")) {
          lignes.push({ id: rb.id, montant: rb.montantCentimes, pi: rb.cible });
          continue;
        }
        const [enc] = await tx
          .select({ reference: paiements.reference })
          .from(paiements)
          .where(and(eq(paiements.reservationId, rb.reservationId), eq(paiements.sens, "encaissement"), eq(paiements.etat, "reussi"), eq(paiements.fournisseur, "stripe")))
          .orderBy(desc(paiements.regleLe));
        lignes.push({ id: rb.id, montant: rb.montantCentimes, pi: enc?.reference ?? "" });
      }
      return { compte, lignes };
    },
    b,
  );
  if (!a.compte) {
    if (bilan) bilan.echec += a.lignes.length;
    return 0;
  }
  let n = 0;
  for (const l of a.lignes) {
    if (!l.pi.startsWith("pi_")) {
      console.error("Remboursement Stripe : encaissement introuvable pour la ligne", l.id);
      continue;
    }
    try {
      const fait = await porte.rembourser(a.compte, l.pi, l.montant, l.id);
      await avecCave(caveId, async (tx) => {
        await tx.update(paiements).set({ etat: fait.etat, reference: fait.id, regleLe: maintenant }).where(and(eq(paiements.id, l.id), eq(paiements.etat, "en_attente")));
        if (fait.differe) {
          await tx.update(messagesVisiteur)
            .set({ details: sql`${messagesVisiteur.details} || '{"remboursementDiffere":true}'::jsonb` })
            .where(sql`${messagesVisiteur.details}->>'remboursementId' = ${l.id}`);
        }
      }, b);
      if (fait.etat === "reussi") n++;
      else console.error("Remboursement Stripe refusé pour la ligne", l.id);
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code && code >= 400 && code < 500 && code !== 429) {
        // Stripe refuse pour de bon (déjà remboursé, montant trop grand…) : la ligne échoue, l'argent n'est plus compté comme rendu.
        await avecCave(caveId, (tx) => tx.update(paiements).set({ etat: "echoue", regleLe: maintenant }).where(and(eq(paiements.id, l.id), eq(paiements.etat, "en_attente"))), b);
        console.error("Remboursement Stripe refusé pour la ligne", l.id, e instanceof Error ? e.message : e);
      } else {
        // Réseau ou Stripe indisponible : la ligne reste en attente, la tâche du soir réessaie avec la même clé.
        console.error("Remboursement Stripe : échec, nouvel essai ce soir.", l.id, e instanceof Error ? e.message : e);
      }
    }
  }
  if (bilan) bilan.echec += a.lignes.length - n;
  return n;
}

/** Pour la tâche du soir : les remboursements restés en route, cave par cave. */
export async function executerRemboursementsPourToutes(maintenant: Date, b?: Base): Promise<Bilan> {
  return pourChaqueCave((cave, bilan) => executerRemboursements(cave.id, maintenant, STRIPE, b, bilan), b);
}

/**
 * Seulement une réservation encore « à payer » : un paiement confirmé entre-temps n'est jamais annulé (audit n° 2).
 * `echueAvant` : ni une réservation que le visiteur vient de reprendre pendant la tâche du soir (D-195).
 */
export async function liberer(tx: Transaction, caveId: string, reservationId: string, maintenant: Date, echueAvant?: Date): Promise<boolean> {
  const [fait] = await tx
    .update(reservations)
    .set({ statut: "annulee_visiteur", motifAnnulation: MOTIF_EXPIRE, tenueJusquAu: null, modifieeLe: maintenant })
    .where(and(eq(reservations.id, reservationId), eq(reservations.statut, "a_payer"), echueAvant && lt(reservations.tenueJusquAu, echueAvant)))
    .returning({ id: reservations.id });
  if (!fait) return false;
  await abandonnerEnAttente(tx, reservationId);
  await tx.update(demandes).set({ etat: "envoyee", reservationId: null, modifieeLe: maintenant })
    .where(and(eq(demandes.reservationId, reservationId), eq(demandes.etat, "inscrite")));
  await noter(tx, caveId, "reservation", reservationId, "annulee", { motif: MOTIF_EXPIRE }, "visiteur");
  return true;
}

/**
 * La tâche du soir : les paiements jamais faits rendent leurs places pour de bon (elles ne comptaient déjà plus).
 * Seulement une fois la page Stripe fermée (`SESSION_MINUTES` après la fin du délai) : avant, le visiteur peut encore payer,
 * et `placeEncore` le confirme s'il reste de la place (audit n° 2).
 */
export function libererPaiementsExpires(cave: Cave, maintenant: Date, b?: Base): Promise<number> {
  return avecCave(
    cave.id,
    async (tx) => {
      const pageFermee = new Date(maintenant.getTime() - SESSION_MINUTES * 60_000);
      const expirees = await tx
        .select({ id: reservations.id })
        .from(reservations)
        .where(and(eq(reservations.statut, "a_payer"), lt(reservations.tenueJusquAu, pageFermee)));
      let n = 0;
      for (const r of expirees) if (await liberer(tx, cave.id, r.id, maintenant, pageFermee)) n++;
      return n;
    },
    b,
  );
}

/** Pour la tâche du soir : toutes les caves, l'une après l'autre ; une cave en erreur n'arrête pas les autres. */
export function libererPourToutes(maintenant: Date, b?: Base) {
  return pourChaqueCave((cave) => libererPaiementsExpires(cave, maintenant, b), b);
}

/**
 * E8.4 — La cave rembourse, en tout ou en partie. Le visiteur reçoit un message dans sa langue.
 * `payeAffiche` : ce que l'écran montrait comme payé. Autre chose aujourd'hui (le même geste renvoyé après une coupure,
 * un collègue passé avant), et rien ne part : on ne rembourse jamais deux fois sans le savoir.
 */
export function rembourserManuellement(cave: Cave, id: string, montantCentimes: number, motif: string, maintenant: Date, b?: Base, payeAffiche?: number): Promise<void> {
  return avecCave(
    cave.id,
    async (tx) => {
      const [r] = await tx.select().from(reservations).where(eq(reservations.id, id)).for("update");
      if (!r) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.introuvable);
      const { centimes, fournisseur } = await payeDe(tx, id);
      if (payeAffiche !== undefined && payeAffiche !== centimes) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.change);
      if (centimes <= 0 || (fournisseur === "simulation" && !cave.demonstration)) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.rien);
      if (!remboursementPermis(montantCentimes, centimes)) throw new SaisieReservationRefusee(MESSAGES_PAIEMENT.montant);
      const remboursement = await rembourserDans(tx, cave, id, montantCentimes, motif.trim() || "Remboursement par la cave", maintenant);
      await noter(tx, cave.id, "reservation", id, "remboursee", { montantCentimes, motif: motif.trim() });
      await prevenir(tx, cave.id, r, "remboursement", { montantCentimes, remboursementId: remboursement?.remboursementId });
    },
    b,
  );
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
        .innerJoin(caves, eq(caves.id, paiements.caveId))
        .innerJoin(reservations, eq(reservations.id, paiements.reservationId))
        .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
        .where(and(sql`(${caves.demonstration} or ${paiements.fournisseur} = 'stripe')`, eq(paiements.etat, "reussi"), sql`to_char(${paiements.regleLe} at time zone 'Europe/Zurich', 'YYYY-MM') = ${mois}`))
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
