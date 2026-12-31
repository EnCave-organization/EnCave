/** À part de `premiers-pas.ts`, qui embarque zod : ce fichier part sur le téléphone de la cave (D-057). */
import type { SaisiePas1 } from "./premiers-pas";

/** Le formulaire tel que la cave l'a rempli : le serveur l'écrit, l'écran le remet après une coupure. */
export function lireSaisiePas1(fd: FormData): SaisiePas1 {
  const texte = (cle: string) => String(fd.get(cle) ?? "");
  return { langues: fd.getAll("langues").map(String), jours: fd.getAll("jours").map(String), adresse: texte("adresse"), telephone: texte("telephone") };
}
