/** Écrire un fichier CSV qui s'ouvre dans Excel en Suisse : point-virgule, une cellule par valeur. */

export const champCsv = (v: string) => (/[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Un texte saisi (nom, offre) qui commence comme une formule est neutralisé : Excel ne l'exécute pas. */
export const texteCsv = (v: string) => champCsv(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/**
 * Un téléphone écrit avec des espaces : Excel ferait un nombre de « +41791234567 » et perdrait le zéro de « 0791234567 ».
 * Le dernier groupe a toujours deux chiffres, jamais trois : il ne se lit pas comme des milliers.
 */
export function telephoneCsv(v: string | null): string {
  const suisse = /^(\+41|0)(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(v ?? "");
  if (suisse) return `${suisse[1] === "0" ? "0" : "+41 "}${suisse.slice(2).join(" ")}`;
  const etranger = /^(\+\d{2})(\d{4,})$/.exec(v ?? "");
  if (etranger) return `${etranger[1]} ${etranger[2].replace(/\B(?=(\d{2})+$)/g, " ")}`;
  return texteCsv(v ?? "");
}
