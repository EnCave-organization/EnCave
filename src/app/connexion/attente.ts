/** Ce que l'écran du code doit savoir entre les deux étapes (cookie de dix minutes, illisible par la page). */
export type Attente = { email: string; demo?: string; retenu?: boolean };

export function lireAttente(brut: string | undefined): Attente | null {
  if (!brut) return null;
  try {
    const a = JSON.parse(brut) as Attente;
    return typeof a.email === "string" && a.email ? a : null;
  } catch {
    return null;
  }
}
