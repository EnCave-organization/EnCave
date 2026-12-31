/** Par où une demande est arrivée. À part de `choix.ts`, qui embarque zod : ce fichier part sur le téléphone de la cave (D-057). */
export const CANAUX_DEMANDE = ["email", "whatsapp"] as const;
export type CanalDemande = (typeof CANAUX_DEMANDE)[number];
