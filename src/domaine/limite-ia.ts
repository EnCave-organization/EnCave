/**
 * D-205 — Les appels à l'IA hors conversation (offre dictée, traduction, message collé), par cave et par heure.
 * Une boucle ou un abus ne vide pas les crédits. L'assistant a sa propre limite (`REGLAGES_CONVERSATION.questionsParHeure`).
 */
export const LIMITE_IA = { appelsParHeure: 100 } as const;

/** Montré tel quel à la cave, parfois suivi de ce qu'elle peut faire à la place. */
export const MESSAGE_LIMITE_IA = "L'IA a beaucoup travaillé pour toi depuis une heure. Elle reprend un peu plus tard.";
