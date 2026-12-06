import type { Intention } from "@/domaine/assistant/intention";

/** E6.7 et E6.8 — Ce que l'assistant renvoie au fil de la conversation. Rien ne s'écrit sans un geste du vigneron. */
export type CarteInscrire = { offreId: string; offre: string; date: string; jour: string; heure: string; adultes: number; enfants: number; nom: string; contact: string; langue: string; restantes: number; peutForcer: boolean; remarques: string };
export type CarteBloquer = { offreId: string; offre: string; date: string; jour: string; heure: string; inscrits: number };

export type ReponseAssistant =
  | { type: "texte"; texte: string }
  | { type: "liste"; titre: string; lignes: string[]; vide: string }
  | { type: "inscrire"; texte: string; carte: CarteInscrire }
  | { type: "choisir_offre"; texte: string; options: { offreId: string; offre: string }[]; brouillon: Intention }
  | { type: "bloquer"; texte: string; cartes: CarteBloquer[] }
  | { type: "erreur"; texte: string };

/** Un tour de conversation, gardé dans le navigateur le temps de la visite. */
export type Tour = { de: "moi"; texte: string; voix?: boolean } | { de: "assistant"; reponse: ReponseAssistant; fait?: string; ecartee?: boolean };
