/** Les initiales de la cave, pour sa pastille : « Cave des Trois Murets » → « TM ». */
export function initiales(nom: string): string {
  const tous = nom.replace(/(^|\s)[ld]['’]/gi, "$1").trim().split(/\s+/);
  const mots = tous.filter((m) => m.length > 2 && m[0] === m[0].toUpperCase() && !/^(Cave|Caves|Maison|Domaine)$/i.test(m));
  const choisis = (mots.length ? mots : tous).slice(0, 2);
  return choisis.map((m) => m.charAt(0).toUpperCase()).join("");
}
