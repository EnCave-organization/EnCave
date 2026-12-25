import { REGLAGES_CONVERSATION, type Historique } from "@/domaine/assistant/conversation";

/** E6.7 et E6.8 — Ce que l'assistant renvoie au fil de la conversation. Rien ne s'écrit sans un geste de la cave. */
export type CarteInscrire = { type: "inscrire"; offreId: string; offre: string; date: string; jour: string; heure: string; adultes: number; enfants: number; nom: string; contact: string; langue: string; restantes: number; peutForcer: boolean; remarques: string; corrige: boolean };
export type CarteBloquer = { type: "bloquer"; offreId: string; offre: string; date: string; jour: string; heure: string; inscrits: number };
export type Carte = CarteInscrire | CarteBloquer;
export type LienAssistant = { href: string; libelle: string };

export type ReponseAssistant = { texte: string; cartes: Carte[]; liens: LienAssistant[]; erreur?: true };

/** Ce que la cave a fait d'une fiche. */
export type EtatCarte = { etat: "en_cours" } | { etat: "faite"; texte: string; href?: string } | { etat: "refusee"; texte: string } | { etat: "ecartee" } | { etat: "remplacee" };

/** Un tour de conversation, gardé dans le navigateur le temps de la visite. */
export type Tour = { de: "moi"; texte: string; voix?: boolean } | ({ de: "assistant"; etats: Record<number, EtatCarte> } & ReponseAssistant);

const resumeCarte = (c: Carte) =>
  c.type === "inscrire"
    ? `fiche d'inscription « ${c.nom} », ${c.adultes} adulte(s) et ${c.enfants} enfant(s), ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}`
    : `fiche de blocage, ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}`;

const resumeEtat = (e: EtatCarte | undefined) =>
  !e ? "pas encore validée par la cave" : e.etat === "en_cours" ? "en cours d'enregistrement" : e.etat === "faite" ? "validée par la cave, c'est fait" : e.etat === "ecartee" ? "écartée par la cave" : e.etat === "remplacee" ? "remplacée par une fiche plus récente" : `pas faite : ${e.texte}`;

/** La conversation telle que l'IA la relit : les textes, et ce que sont devenues les fiches. Les pannes n'y sont pas. */
export function enHistorique(tours: Tour[]): Historique {
  return tours.slice(-REGLAGES_CONVERSATION.messagesMax).flatMap((t): Historique => {
    if (t.de === "moi") return [{ de: "moi", texte: t.texte }];
    if (t.erreur) return [];
    return [{ de: "assistant", texte: t.texte }, ...t.cartes.map((c, i) => ({ de: "note" as const, texte: `${resumeCarte(c)} : ${resumeEtat(t.etats[i])}.` }))];
  });
}

/**
 * La fiche en attente que `nouvelle` remplace, ou -1. L'IA dit si elle corrige (« plutôt à 16 h ») : on prend alors la fiche
 * au même nom et au même jour, sinon au même nom, sinon la dernière. Sans correction, seule une fiche identique est remplacée :
 * « Müller aussi dimanche » en fait deux.
 */
export function ficheVisee(enAttente: Carte[], nouvelle: CarteInscrire): number {
  const derniere = (vaut: (c: CarteInscrire) => boolean) => enAttente.findLastIndex((c) => c.type === "inscrire" && vaut(c));
  const memeNom = (c: CarteInscrire) => c.nom.toLowerCase() === nouvelle.nom.toLowerCase();
  const memeJour = (c: CarteInscrire) => memeNom(c) && c.date === nouvelle.date;
  if (!nouvelle.corrige) return derniere((c) => memeJour(c) && c.heure === nouvelle.heure && c.offreId === nouvelle.offreId);
  return [memeJour, memeNom, () => true].map(derniere).find((i) => i >= 0) ?? -1;
}

/** Les fiches d'une nouvelle réponse remplacent celles qu'elles corrigent : la cave ne peut pas inscrire les deux par erreur. */
export function remplacerFiches(tours: Tour[], nouvelles: Carte[]): Tour[] {
  return nouvelles.reduce<Tour[]>((ts, n) => {
    if (n.type !== "inscrire") return ts;
    const attente = ts.flatMap((t, i) => (t.de === "moi" ? [] : t.cartes.flatMap((carte, j) => (t.etats[j] ? [] : [{ i, j, carte }]))));
    const visee = attente[ficheVisee(attente.map((x) => x.carte), n)];
    if (!visee) return ts;
    return ts.map((t, i) => (i === visee.i && t.de === "assistant" ? { ...t, etats: { ...t.etats, [visee.j]: { etat: "remplacee" } } } : t));
  }, tours);
}
