/** Ce que l'écran de l'assistant partage avec le serveur : ni schéma, ni outil, le téléphone ne charge que ça. */
import { peutAcceder, type Partie, type Role } from "@/domaine/connexion/choix";

export const REGLAGES_CONVERSATION = {
  /** La variable OPENROUTER_MODELE_CONVERSATION le remplace sans changer le code. */
  modele: "mistralai/mistral-5-flash",
  /** Le délai d'une réponse entière, recherches comprises. */
  delaiMs: 45_000,
  /** Recherches puis réponse : au plus tant d'appels à l'IA par question. Le dernier se fait sans outil. */
  appelsMax: 6,
  longueurMaxPhrase: 1_000,
  /** Ce dont il se souvient : les derniers messages de la conversation. */
  messagesMax: 30,
  longueurMaxMessage: 3_000,
  /** Au plus tant de lignes rendues par une recherche ; au-delà, l'IA le sait et resserre. */
  lignesMax: 60,
  joursReservationsMax: 366,
  joursPlacesMax: 31,
  /** Par cave et par heure : une boucle ou un abus ne vide pas les crédits. */
  questionsParHeure: 100,
} as const;

/** Les exemples proposés sous le champ. */
export const EXEMPLES_ASSISTANT: readonly { texte: string; partie?: Partie }[] = [
  { texte: "On a des réservations bientôt ?" },
  { texte: "Il reste de la place samedi ?" },
  { texte: "J'ai 6 personnes à inscrire samedi", partie: "gerer_reservations" },
  { texte: "Qu'est-ce que je dois traiter ?", partie: "demandes" },
];
export const exemplesPour = (role: Role) => EXEMPLES_ASSISTANT.filter((e) => !e.partie || peutAcceder(role, e.partie)).map((e) => e.texte);

/** Paragraphes et listes, pour l'affichage. */
export function enBlocs(t: string): ({ type: "texte"; texte: string } | { type: "liste"; lignes: string[] })[] {
  const blocs: ReturnType<typeof enBlocs> = [];
  for (const brute of t.split("\n")) {
    const ligne = brute.trim();
    if (!ligne) continue;
    const puce = /^- (.+)$/.exec(ligne);
    const dernier = blocs.at(-1);
    if (puce && dernier?.type === "liste") dernier.lignes.push(puce[1]);
    else if (puce) blocs.push({ type: "liste", lignes: [puce[1]] });
    else blocs.push({ type: "texte", texte: ligne });
  }
  return blocs;
}
