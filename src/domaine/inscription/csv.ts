/**
 * Un petit analyseur CSV, sans dépendance (RFC 4180) : champs entre guillemets,
 * guillemets doublés, virgules et retours à la ligne dans un champ.
 */
export function lireCsv(texte: string): string[][] {
  const lignes: string[][] = [];
  let ligne: string[] = [];
  let champ = "";
  let entreGuillemets = false;
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (entreGuillemets) {
      if (c === '"') {
        if (texte[i + 1] === '"') {
          champ += '"';
          i++;
        } else entreGuillemets = false;
      } else champ += c;
    } else if (c === '"') entreGuillemets = true;
    else if (c === ",") {
      ligne.push(champ);
      champ = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texte[i + 1] === "\n") i++;
      ligne.push(champ);
      lignes.push(ligne);
      ligne = [];
      champ = "";
    } else champ += c;
  }
  if (champ !== "" || ligne.length) {
    ligne.push(champ);
    lignes.push(ligne);
  }
  return lignes;
}

/** Les lignes d'un CSV avec en-tête, sous forme d'objets (la première ligne donne les noms). */
export function enregistrementsCsv(texte: string): Record<string, string>[] {
  const [entete, ...lignes] = lireCsv(texte);
  if (!entete) return [];
  return lignes.filter((l) => l.some((c) => c !== "")).map((l) => Object.fromEntries(entete.map((nom, i) => [nom, l[i] ?? ""])));
}
