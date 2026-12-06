/**
 * Le message d'une clé lue dans l'adresse (`?fait=…`, `?erreur=…`). Seule une clé propre à la table compte :
 * `__proto__` ou `constructor` ne renvoient rien au lieu de faire planter la page (audit n° 10).
 */
export function messageDe<T>(table: Readonly<Record<string, T>>, cle: unknown): T | undefined {
  return typeof cle === "string" && Object.hasOwn(table, cle) ? table[cle] : undefined;
}
