/**
 * E2.4 — Prévenir les visiteurs d'une fermeture : où en est chacun, et ce que l'écran en dit.
 * Règles pures, tirées de la maquette validée le 29.12.2026 (`docs/maquettes/prevenir-fermeture`).
 */
import { ERREUR_PREVENU, type EtatEnvoi } from "@/domaine/notifications/choix";
import { FUSEAU, LOCALE_INTERFACE } from "@/domaine/offres/format";
import type { StatutReservation } from "@/domaine/reservations/choix";
import type { MoyenPrevenir } from "./choix";
import type { DateLocale } from "./heure";

/** Ce qui est noté pour une réservation et une fermeture. `etat` et `erreur` : ceux de l'e-mail, vides au téléphone. */
export type NotePrevenu = { date: DateLocale; moyen: MoyenPrevenir; le: Date; etat: EtatEnvoi | null; erreur: string | null };

export type EtatPrevenu = "a_prevenir" | "sans_email" | "email_impossible" | "demande" | "paiement" | "envoi" | "prevenu" | "pas_parti";

/** `emailPossible` : la réponse de `peutPrevenir` pour ce visiteur. `prevenuDeFermeture` est sa sœur en base, pour le rappel de la veille : elle compte aussi un échec encore à retenter. */
export function etatPrevenu(r: { date: DateLocale; statut: StatutReservation; email: string | null }, note: NotePrevenu | null, emailPossible: boolean): EtatPrevenu {
  if (r.statut === "demandee") return "demande";
  if (r.statut === "a_payer") return "paiement";
  // Prévenu pour une autre date : la réservation a été déplacée depuis, et tombe encore un jour fermé.
  if (note && note.date === r.date) {
    if (note.moyen === "telephone" || note.etat === "envoye" || note.erreur === ERREUR_PREVENU) return "prevenu";
    if (note.etat === "a_envoyer" || note.etat === "en_cours") return "envoi";
    // L'adresse a été effacée depuis : réessayer ne mènerait à rien, il reste le téléphone.
    return r.email ? "pas_parti" : "sans_email";
  }
  return emailPossible ? "a_prevenir" : r.email ? "email_impossible" : "sans_email";
}

export const aAppeler = (e: EtatPrevenu) => e === "sans_email" || e === "email_impossible";
/** Le message est parti ou part : ce visiteur croit que la cave ferme. */
export const croitFerme = (e: EtatPrevenu) => e === "prevenu" || e === "envoi";

/** Au-delà, la liste se déplie et tout se décoche d'un toucher : une fermeture de vendanges peut toucher des dizaines de visites. */
export const TOUCHEES_MONTREES = 5;

/** Pas partis d'abord, puis ce qui attend la cave, puis ce qui est fait. Dans un même rang, l'ordre reçu (les dates) ne change pas. */
export function parRang<T extends { etat: EtatPrevenu }>(touchees: T[]): T[] {
  const rang = (t: T) => (t.etat === "pas_parti" ? 0 : croitFerme(t.etat) ? 2 : 1);
  return [...touchees].sort((a, b) => rang(a) - rang(b));
}

const pluriel = (n: number, un: string, plusieurs: string) => (n ? `${n} ${n > 1 ? plusieurs : un}` : "");

/** La ligne au-dessus de la liste. `alerte` : il reste quelqu'un à prévenir, à appeler ou à traiter. */
export function resumeTouchees(etats: EtatPrevenu[]): { texte: string; alerte: boolean } {
  const n = (...voulus: EtatPrevenu[]) => etats.filter((e) => voulus.includes(e)).length;
  const debut = `${pluriel(etats.length, "réservation", "réservations")} ces jours-là : `;
  // Rien n'est encore fait : pas de compte à lire.
  if (n("a_prevenir") && etats.every((e) => e === "a_prevenir" || aAppeler(e))) return { texte: `${debut}à prévenir`, alerte: true };
  const reste = [
    pluriel(n("pas_parti"), "message pas parti", "messages pas partis"),
    pluriel(n("a_prevenir"), "à prévenir", "à prévenir"),
    pluriel(n("sans_email", "email_impossible"), "à appeler", "à appeler"),
    pluriel(n("demande"), "à traiter", "à traiter"),
    pluriel(n("envoi"), "message en cours d'envoi", "messages en cours d'envoi"),
    pluriel(n("paiement"), "paiement en cours", "paiements en cours"),
  ].filter(Boolean);
  return { texte: debut + (reste.join(", ") || "à déplacer ou annuler"), alerte: reste.length > 0 };
}

const jourMois = new Intl.DateTimeFormat(LOCALE_INTERFACE, { timeZone: FUSEAU, day: "numeric", month: "short" });
export const libellePrevenu = (le: Date) => `Prévenu le ${jourMois.format(le)}`;

/** Le message en bas d'écran après l'envoi. `aAppeler` : les noms de ceux qui n'ont pas d'e-mail. */
export function messageEnvoi(partis: number, aAppeler: string[]): string {
  const suite = aAppeler.length > 1 ? ` ${aAppeler.length} autres restent à appeler.` : aAppeler.length ? ` ${aAppeler[0]} reste à appeler.` : "";
  return `Un message part à ${pluriel(partis, "visiteur", "visiteurs")}.${suite}`;
}

/** À la suite de « Tes offres seront de nouveau proposées ces jours-là. » */
export function rappelRetrait(prevenus: number): string {
  if (!prevenus) return "";
  return ` ${pluriel(prevenus, "visiteur croit", "visiteurs croient")} déjà que tu fermes : à toi de ${prevenus > 1 ? "les" : "le"} recontacter. Si tu recrées cette fermeture, ${prevenus > 1 ? "ils seront" : "il sera"} de nouveau à prévenir.`;
}
