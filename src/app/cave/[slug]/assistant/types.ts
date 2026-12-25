import { REGLAGES_CONVERSATION } from "@/domaine/assistant/affichage";
import type { Historique } from "@/domaine/assistant/conversation";

/** E6.7 et E6.8 — Ce que l'assistant renvoie au fil de la conversation. Rien ne s'écrit sans un geste de la cave. */
export type CarteInscrire = { type: "inscrire"; offreId: string; offre: string; date: string; jour: string; heure: string; adultes: number; enfants: number; nom: string; contact: string; langue: string; restantes: number; peutForcer: boolean; remarques: string; corrige: number | null };
export type CarteBloquer = { type: "bloquer"; offreId: string; offre: string; date: string; jour: string; heure: string; inscrits: number; corrige: number | null };
export type Carte = CarteInscrire | CarteBloquer;
export type LienAssistant = { href: string; libelle: string };

export type ReponseAssistant = { texte: string; cartes: Carte[]; liens: LienAssistant[]; erreur?: true };

/** Ce que la cave a fait d'une fiche. */
export type EtatCarte = { etat: "en_cours" } | { etat: "faite"; texte: string; href?: string } | { etat: "refusee"; texte: string } | { etat: "inconnue"; texte: string } | { etat: "ecartee" } | { etat: "remplacee" };

/** Un tour de conversation, gardé dans le navigateur le temps de la visite. `provisoire` : un message vocal pas encore transcrit. */
export type Tour = { de: "moi"; texte: string; voix?: boolean; provisoire?: true } | ({ de: "assistant"; etats: Record<number, EtatCarte> } & ReponseAssistant);

const resumeCarte = (c: Carte) =>
  c.type === "inscrire"
    ? `fiche d'inscription « ${c.nom} », ${c.adultes} adulte(s) et ${c.enfants} enfant(s), ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}, contact : ${c.contact || "aucun"}, langue : ${c.langue}${c.remarques && `, remarques : ${c.remarques}`}`
    : `fiche de blocage, ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}`;

const resumeEtat = (e: EtatCarte | undefined) =>
  !e ? "pas encore validée par la cave" : e.etat === "en_cours" ? "en cours d'enregistrement" : e.etat === "faite" ? "validée par la cave, c'est fait" : e.etat === "ecartee" ? "écartée par la cave" : e.etat === "inconnue" ? "la connexion a coupé, on ne sait pas si c'est enregistré : cherche la réservation ou le créneau avant toute nouvelle fiche" : e.etat === "remplacee" ? "remplacée par une fiche plus récente" : `pas faite : ${e.texte}`;

/** Toutes les fiches de la conversation, dans l'ordre : la place d'une fiche est son numéro (à partir de 1). */
const fichesDe = (tours: Tour[]) => tours.flatMap((t, i) => (t.de === "moi" ? [] : t.cartes.map((carte, j) => ({ i, j, carte, etat: t.etats[j] as EtatCarte | undefined }))));

/** La conversation telle que l'IA la relit : les textes, et ce que sont devenues les fiches. Les pannes n'y sont pas. */
export function enHistorique(tours: Tour[]): Historique {
  const debut = Math.max(0, tours.length - REGLAGES_CONVERSATION.messagesMax);
  const fiches = fichesDe(tours).map((f, k) => ({ ...f, numero: k + 1 }));
  return tours.flatMap((t, i): Historique => {
    if (i < debut) return [];
    if (t.de === "moi") return t.provisoire ? [] : [{ de: "moi", texte: t.texte }];
    if (t.erreur) return [];
    const notes = fiches.filter((f) => f.i === i).map((f) => ({
      de: "note" as const,
      texte: `fiche n° ${f.numero}, ${resumeCarte(f.carte)} : ${resumeEtat(f.etat)}.`,
      ...(!f.etat && { fiche: { numero: f.numero, type: f.carte.type } }),
    }));
    return [{ de: "assistant", texte: t.texte }, ...notes];
  });
}

/** Deux fois la même fiche : même offre, même heure et, pour une inscription, même nom. */
export const memeFiche = (a: Carte, b: Carte) =>
  a.offreId === b.offreId && a.date === b.date && a.heure === b.heure &&
  (a.type === "inscrire" ? b.type === "inscrire" && a.nom.toLowerCase() === b.nom.toLowerCase() : b.type === "bloquer");

/**
 * Une nouvelle fiche remplace celle dont l'IA a donné le numéro, sinon une fiche identique : la cave ne peut pas valider
 * les deux par erreur. Une fiche déjà validée ne bouge jamais, et « Müller aussi dimanche » en fait deux.
 */
export function remplacerFiches(tours: Tour[], nouvelles: Carte[]): Tour[] {
  const visees = fichesDe(tours).filter((f, k) => !f.etat && nouvelles.some((n) => (n.corrige ? n.corrige === k + 1 && n.type === f.carte.type : memeFiche(f.carte, n))));
  if (!visees.length) return tours;
  return tours.map((t, i) => {
    const ici = visees.filter((f) => f.i === i);
    return t.de === "moi" || !ici.length ? t : { ...t, etats: { ...t.etats, ...Object.fromEntries(ici.map((f) => [f.j, { etat: "remplacee" as const }])) } };
  });
}
