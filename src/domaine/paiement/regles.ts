/**
 * E8 — Les règles du paiement en ligne (référence, section E8 ; D-066, D-079).
 * EnCave ne détient jamais l'argent : il passe par le prestataire, sur le compte de la cave.
 */
import { champCsv, texteCsv } from "@/domaine/csv";
import type { IssueEnLigne } from "@/domaine/module/regles";
import { formaterChf } from "@/domaine/offres/format";
import { LIBELLES_MOYEN, type EtatPaiement, type ModePaiement, type MoyenPaiement, type SensPaiement } from "./choix";

/** Stripe garde une page de paiement ouverte au moins 30 minutes : les places, elles, restent tenues 15 minutes. */
export const SESSION_MINUTES = 31;

export const REGLES_PAIEMENT = {
  /** Règle E8 : les places sont tenues 15 minutes pendant le paiement. */
  tenueMinutes: 15,
  /** Acompte proposé quand la cave choisit « acompte » (maquette : 30 %). */
  acompteDefautPourcent: 30,
  acompteMinPourcent: 10,
  acompteMaxPourcent: 90,
} as const;

export const MESSAGES_PAIEMENT = {
  acompte: `L'acompte va de ${REGLES_PAIEMENT.acompteMinPourcent} à ${REGLES_PAIEMENT.acompteMaxPourcent} %.`,
  montant: "Indique un montant à rembourser, au plus ce qui a été payé.",
  change: "Un remboursement ou un paiement a été noté depuis l'ouverture de cette fiche. Rien de plus n'est parti : regarde les montants à jour avant de rembourser encore.",
  rien: "Rien n'a été payé en ligne pour cette réservation.",
  expire: "Le temps pour payer est passé et le créneau n'a plus assez de places.",
  deja: "Cette réservation est déjà payée.",
  introuvable: "Ce paiement n'existe pas.",
  confirmation: "Le paiement en ligne se fait au moment de réserver : il demande une confirmation immédiate. Pour une offre que tu valides toi-même, choisis « sur place ».",
} as const;

/** Un paiement en ligne est-il demandé à la réservation ? Seulement pour un montant connu et positif. */
export function paiementEnLigne(mode: ModePaiement, montantCentimes: number | null): boolean {
  return (mode === "acompte" || mode === "complet") && montantCentimes !== null && montantCentimes > 0;
}

/** E8.1 — Ce que le visiteur paie en ligne : tout, ou l'acompte arrondi au franc supérieur. */
export function aPayerEnLigne(mode: ModePaiement, montantCentimes: number | null, acomptePourcent: number | null): number {
  if (!paiementEnLigne(mode, montantCentimes)) return 0;
  if (mode === "complet") return montantCentimes!;
  const pourcent = acomptePourcent ?? REGLES_PAIEMENT.acompteDefautPourcent;
  return Math.min(montantCentimes!, Math.ceil((montantCentimes! * pourcent) / 100 / 100) * 100);
}

export function acompteValide(p: number): boolean {
  return Number.isInteger(p) && p >= REGLES_PAIEMENT.acompteMinPourcent && p <= REGLES_PAIEMENT.acompteMaxPourcent;
}

export type Mouvement = { sens: SensPaiement; etat: EtatPaiement; montantCentimes: number };

/**
 * Un mouvement qui compte : un encaissement réussi, ou un remboursement réussi ou demandé au prestataire.
 * Un remboursement en route (Stripe le traite juste après l'action, D-083) compte déjà : on ne rembourse jamais deux fois.
 */
const compte = (m: Mouvement) => m.etat === "reussi" || (m.sens === "remboursement" && m.etat === "en_attente");

/** Ce qui a été remboursé (ou part en remboursement). */
export function remboursePar(ms: Mouvement[]): number {
  return ms.filter((m) => compte(m) && m.sens === "remboursement").reduce((n, m) => n + m.montantCentimes, 0);
}

/** Ce qui est réellement payé, remboursements déduits. */
export function payeNet(ms: Mouvement[]): number {
  return ms.filter(compte).reduce((n, m) => n + (m.sens === "encaissement" ? m.montantCentimes : -m.montantCentimes), 0);
}

type MouvementCible = Mouvement & { reference: string; cible: string };

const renduSur = (e: MouvementCible, ms: MouvementCible[]) =>
  ms.filter((r) => r.sens === "remboursement" && r.cible !== "" && r.cible === e.reference && compte(r)).reduce((n, r) => n + r.montantCentimes, 0);

/**
 * Ce que le visiteur a versé en ligne, sans déduire ce que la cave lui a rendu. Un paiement rendu en entier
 * (payé en double) ne compte pas, tant qu'il en reste un autre.
 */
export function verseEnLigne(ms: MouvementCible[]): number {
  const encaisses = ms.filter((m) => m.sens === "encaissement" && m.etat === "reussi");
  const gardes = encaisses.filter((e) => renduSur(e, ms) < e.montantCentimes);
  return (gardes.length ? gardes : encaisses).reduce((n, e) => n + e.montantCentimes, 0);
}

/**
 * Le solde que l'on réclame au visiteur : ce qu'il n'a jamais versé. Un remboursement peut être un geste commercial :
 * il ne redevient pas une dette. S'il reste un doute, la fiche de la cave dit « solde à vérifier » (D-080).
 */
export const soldeVisiteur = (total: number, verse: number) => Math.max(0, total - verse);

/**
 * Le paiement Stripe à rembourser : celui qui a le plus à rendre. Un paiement en double, déjà rendu,
 * n'est jamais visé une seconde fois (audit n° 6). Vide s'il n'y a rien chez Stripe.
 */
export function cibleStripe(ms: (MouvementCible & { fournisseur: string })[]): string {
  let meilleur = { pi: "", reste: 0 };
  for (const e of ms) {
    if (e.sens !== "encaissement" || e.etat !== "reussi" || e.fournisseur !== "stripe") continue;
    const rendu = renduSur(e, ms);
    if (e.montantCentimes - rendu > meilleur.reste) meilleur = { pi: e.reference, reste: e.montantCentimes - rendu };
  }
  return meilleur.pi;
}

/**
 * E8.3 — Le remboursement prévu à l'annulation. Par la cave : toujours intégral (règle E8).
 * Par le visiteur : intégral dans le délai d'annulation gratuite de l'offre, rien après.
 */
export function remboursementPrevu(p: { paye: number; par: "cave" | "visiteur"; heuresAvant: number; annulationGratuiteHeures: number }): number {
  if (p.paye <= 0) return 0;
  if (p.par === "cave") return p.paye;
  return p.heuresAvant >= p.annulationGratuiteHeures ? p.paye : 0;
}

/** E8.4 — Un remboursement manuel : total ou partiel, jamais plus que ce qui reste payé. */
export function remboursementPermis(montantCentimes: number, paye: number): boolean {
  return Number.isInteger(montantCentimes) && montantCentimes > 0 && montantCentimes <= paye;
}

/** La place d'un paiement dans la fiche et la liste du jour (maquette : payInfo). */
export function etatEncaissement(p: { mode: ModePaiement; montantCentimes: number | null; paye: number; rembourse?: number; annulee: boolean; aPayer: boolean; nonTermine?: boolean }): { libelle: string; ton: "ok" | "info" | "attention" | "neutral" } {
  const { montantCentimes: total, paye } = p;
  const rembourse = p.rembourse ?? 0;
  if (p.annulee) return { libelle: paye > 0 ? `Reste à rembourser : ${formaterChf(paye)}` : "", ton: "neutral" };
  if (p.aPayer) return { libelle: p.nonTermine ? "Paiement non terminé" : "Paiement en cours", ton: "attention" };
  if (total === null || total < 0) return { libelle: "Prix à fixer", ton: "attention" };
  // Un groupe qui a diminué après paiement : la cave voit ce qu'elle doit rendre (campagne secrétaire E6 à E8),
  // même après un premier remboursement partiel (audit n° 4).
  if (paye > total) return { libelle: `Trop-perçu : ${formaterChf(paye - total)} à rembourser`, ton: "attention" };
  if (total === 0) return { libelle: "Gratuit", ton: "neutral" };
  const du = Math.max(0, total - paye);
  // Le remboursement peut aussi être un geste commercial. Montrer l'écart net sans réclamer la somme.
  if (rembourse > 0) {
    return { libelle: `Payé en ligne, ${formaterChf(rembourse)} remboursés${du > 0 ? `, solde de ${formaterChf(du)} à vérifier` : ""}`, ton: du > 0 ? "attention" : "ok" };
  }
  if (paye > 0 && du === 0) return { libelle: "Payé en ligne", ton: "ok" };
  if (paye > 0) return { libelle: `Acompte payé, solde de ${formaterChf(du)} sur place`, ton: "info" };
  if (p.mode === "aucun") return { libelle: "Sans paiement", ton: "neutral" };
  return { libelle: `À encaisser sur place : ${formaterChf(du)}`, ton: "neutral" };
}

export type LigneReleve = { le: Date; sens: SensPaiement; montantCentimes: number; moyen: MoyenPaiement | null; numero: number; nom: string; offre: string; reference: string };

/** E8.5 — Le relevé du mois : encaissé, remboursé, net. Au centime près (critère E8). */
export function totauxReleve(lignes: LigneReleve[]): { encaisse: number; rembourse: number; net: number } {
  const encaisse = lignes.filter((l) => l.sens === "encaissement").reduce((n, l) => n + l.montantCentimes, 0);
  const rembourse = lignes.filter((l) => l.sens === "remboursement").reduce((n, l) => n + l.montantCentimes, 0);
  return { encaisse, rembourse, net: encaisse - rembourse };
}

export const centimesEnTexte = (c: number) => `${c < 0 ? "-" : ""}${Math.floor(Math.abs(c) / 100)}.${String(Math.abs(c) % 100).padStart(2, "0")}`;

/** E8.5 — L'export pour la comptabilité : point-virgule (Excel suisse), montants en CHF à deux décimales. */
export function releveCsv(lignes: LigneReleve[]): string {
  const fmt = new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" });
  const entete = ["Date", "Mouvement", "Montant CHF", "Moyen", "Réservation", "Visiteur", "Offre", "Référence"];
  const corps = lignes.map((l) =>
    [
      fmt.format(l.le),
      l.sens === "encaissement" ? "Encaissement" : "Remboursement",
      centimesEnTexte(l.sens === "encaissement" ? l.montantCentimes : -l.montantCentimes),
      l.moyen ? LIBELLES_MOYEN[l.moyen] : "",
      String(l.numero),
      texteCsv(l.nom),
      texteCsv(l.offre),
      texteCsv(l.reference),
    ].join(";"),
  );
  const t = totauxReleve(lignes);
  return [entete.map(champCsv).join(";"), ...corps, ["", "Net", centimesEnTexte(t.net), "", "", "", "", ""].join(";")].join("\r\n") + "\r\n";
}

/** « 2026-12 » : un mois valable ; ses bornes en dates locales. */
export function moisValide(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
}

/** Le mois d'avant ou d'après (« 2026-12 », +1 → « 2027-01 »). */
export function moisVoisin(mois: string, delta: number): string {
  const [a, m] = mois.split("-").map(Number);
  const n = a * 12 + (m - 1) + delta;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`;
}

/** « décembre 2026 ». */
export function libelleMois(mois: string): string {
  const [a, m] = mois.split("-").map(Number);
  return new Intl.DateTimeFormat("fr-CH", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(a, m - 1, 15)));
}

/** Le montant dû à la réservation, une fois la confirmation et le prestataire vérifiés. */
export function montantEnLigne(issue: IssueEnLigne["type"], disponible: boolean, offre: {
  modePaiement: ModePaiement; acomptePourcent: number | null;
}, total: number | null): number {
  return issue === "confirmee" && disponible ? aPayerEnLigne(offre.modePaiement, total, offre.acomptePourcent) : 0;
}
