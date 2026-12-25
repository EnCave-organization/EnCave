import type { Tour } from "./types";

/**
 * La conversation de chaque membre, dans la mémoire de la page seulement. Elle survit à un aller-retour vers un autre
 * écran, même pendant une réponse ou une inscription ; elle disparaît quand on recharge, ferme la page ou se déconnecte.
 */
const gardees = new Map<string, Tour[]>();
const abonnes = new Set<() => void>();
const prevenir = () => abonnes.forEach((f) => f());

export const abonner = (f: () => void) => {
  abonnes.add(f);
  return () => void abonnes.delete(f);
};
export const conversationDe = (membre: string) => gardees.get(membre);
export function garder(membre: string, tours: Tour[] | null) {
  if (tours) gardees.set(membre, tours);
  else gardees.delete(membre);
  prevenir();
}
/** À la déconnexion : la personne suivante sur ce poste ne lit rien. */
export function oublierConversations() {
  gardees.clear();
  prevenir();
}
