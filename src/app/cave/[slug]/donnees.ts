import { exigerAcces, type CaveConnectee } from "@/app/acces";
import type { Partie } from "@/domaine/connexion/regles";

/**
 * La cave de l'adresse `/cave/<slug>`, pour une personne connectée de cette cave qui a droit à cette partie (D-075).
 * Pas connecté : page de connexion. Pas de cette cave : « Page introuvable ». La session est lue une fois par affichage.
 */
export function caveOu404(slug: string, partie: Partie): Promise<CaveConnectee> {
  return exigerAcces(slug, partie);
}

/** Les initiales de la cave, pour sa pastille : « Cave des Trois Murets » → « TM ». */
export function initiales(nom: string): string {
  const mots = nom.split(/\s+/).filter((m) => m.length > 2 && m[0] === m[0].toUpperCase() && !/^(Cave|Caves|Maison|Domaine)$/i.test(m));
  const choisis = (mots.length ? mots : nom.split(/\s+/)).slice(0, 2);
  return choisis.map((m) => m[0].toUpperCase()).join("");
}
