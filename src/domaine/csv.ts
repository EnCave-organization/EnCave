/** Écrire un fichier CSV qui s'ouvre dans Excel en Suisse : point-virgule, une cellule par valeur. */

export const champCsv = (v: string) => (/[";\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Un texte saisi (nom, offre) qui commence comme une formule est neutralisé : Excel ne l'exécute pas. */
export const texteCsv = (v: string) => champCsv(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/** Les indicatifs d'un et deux chiffres (UIT) ; tous les autres en ont trois, comme le +423 du Liechtenstein. */
const ETRANGER = /^(\+(?:[17]|2[07]|3[0-469]|4[013-9]|5[1-8]|6[0-6]|8[1246]|9[0-58]|\d{3}))(\d{4,})$/;

/**
 * Un téléphone écrit avec des espaces : Excel ferait un nombre de « +41791234567 » et perdrait le zéro de « 0791234567 ».
 * Le dernier groupe a toujours deux chiffres, jamais trois : il ne se lit pas comme des milliers.
 */
export function telephoneCsv(v: string | null): string {
  const suisse = /^(\+41|0)(\d{2})(\d{3})(\d{2})(\d{2})$/.exec(v ?? "");
  if (suisse) return `${suisse[1] === "0" ? "0" : "+41 "}${suisse.slice(2).join(" ")}`;
  const etranger = ETRANGER.exec(v ?? "");
  if (etranger) return `${etranger[1]} ${etranger[2].replace(/\B(?=(\d{2})+$)/g, " ")}`;
  return texteCsv(v ?? "");
}
