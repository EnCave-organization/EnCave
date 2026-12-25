import { REGLAGES_CONVERSATION, type Historique } from "@/domaine/assistant/conversation";

/** E6.7 et E6.8 — Ce que l'assistant renvoie au fil de la conversation. Rien ne s'écrit sans un geste de la cave. */
export type CarteInscrire = { type: "inscrire"; offreId: string; offre: string; date: string; jour: string; heure: string; adultes: number; enfants: number; nom: string; contact: string; langue: string; restantes: number; peutForcer: boolean; remarques: string };
export type CarteBloquer = { type: "bloquer"; offreId: string; offre: string; date: string; jour: string; heure: string; inscrits: number };
export type Carte = CarteInscrire | CarteBloquer;
export type LienAssistant = { href: string; libelle: string };

export type ReponseAssistant = { texte: string; cartes: Carte[]; liens: LienAssistant[]; erreur?: true };

/** Ce que la cave a fait d'une fiche. */
export type EtatCarte = { etat: "faite"; texte: string; href?: string } | { etat: "refusee"; texte: string } | { etat: "ecartee" } | { etat: "remplacee" };

/** Un tour de conversation, gardé dans le navigateur le temps de la visite. */
export type Tour = { de: "moi"; texte: string; voix?: boolean } | ({ de: "assistant"; etats: Record<number, EtatCarte> } & ReponseAssistant);

const resumeCarte = (c: Carte) =>
  c.type === "inscrire"
    ? `fiche d'inscription « ${c.nom} », ${c.adultes} adulte(s) et ${c.enfants} enfant(s), ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}`
    : `fiche de blocage, ${c.offre}, ${c.jour} (${c.date}) à ${c.heure}`;

const resumeEtat = (e: EtatCarte | undefined) =>
  !e ? "pas encore validée par la cave" : e.etat === "faite" ? "validée par la cave, c'est fait" : e.etat === "ecartee" ? "écartée par la cave" : e.etat === "remplacee" ? "remplacée par une fiche plus récente" : `pas faite : ${e.texte}`;

/** La conversation telle que l'IA la relit : les textes, et ce que sont devenues les fiches. Les pannes n'y sont pas. */
export function enHistorique(tours: Tour[]): Historique {
  return tours.slice(-REGLAGES_CONVERSATION.messagesMax).flatMap((t): Historique => {
    if (t.de === "moi") return [{ de: "moi", texte: t.texte }];
    if (t.erreur) return [];
    return [{ de: "assistant", texte: t.texte }, ...t.cartes.map((c, i) => ({ de: "note" as const, texte: `${resumeCarte(c)} : ${resumeEtat(t.etats[i])}.` }))];
  });
}

/** Une fiche corrigée (« plutôt à 16 h ») remplace la précédente au même nom : la cave ne peut pas inscrire les deux par erreur. */
export function remplacerFiches(tours: Tour[], nouvelles: Carte[]): Tour[] {
  const noms = new Set(nouvelles.flatMap((c) => (c.type === "inscrire" ? [c.nom.toLowerCase()] : [])));
  if (!noms.size) return tours;
  return tours.map((t) => {
    if (t.de === "moi") return t;
    const etats = { ...t.etats };
    t.cartes.forEach((c, i) => {
      if (c.type === "inscrire" && !etats[i] && noms.has(c.nom.toLowerCase())) etats[i] = { etat: "remplacee" };
    });
    return { ...t, etats };
  });
}
