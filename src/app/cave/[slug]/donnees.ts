import { exigerAcces, type CaveConnectee } from "@/app/acces";
import type { Partie } from "@/domaine/connexion/regles";

/**
 * La cave de l'adresse `/cave/<slug>`, pour une personne connectée de cette cave qui a droit à cette partie (D-075).
 * Pas connecté : page de connexion. Pas de cette cave : « Page introuvable ». La session est lue une fois par affichage.
 */
export function caveOu404(slug: string, partie: Partie): Promise<CaveConnectee> {
  return exigerAcces(slug, partie);
}
