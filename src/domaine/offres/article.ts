/** « à la Dégustation », « à l'Atelier », « au Repas » : l'article vient du premier mot du titre (maquette « Nouvelle réservation »). */
const ARTICLES: [string, string[]][] = [
  ["à la ", ["dégustation", "visite", "soirée", "journée", "sortie", "balade", "fête", "rencontre", "découverte", "matinée"]],
  ["à l'", ["atelier", "apéro", "apéritif", "initiation", "après-midi", "escapade"]],
  ["au ", ["repas", "brunch", "cours", "parcours", "marché", "souper", "dîner", "goûter", "tour"]],
  ["aux ", ["vendanges", "caves", "portes"]],
];

/** Un mot inconnu donne « à « Titre » », juste dans tous les cas. */
export function avecArticle(titre: string): { article: string; nom: string } {
  const mot = titre.trim().split(/[\s,]/)[0].toLowerCase();
  const article = ARTICLES.find(([, mots]) => mots.includes(mot))?.[0];
  return article ? { article, nom: titre } : { article: "à ", nom: `«\u00a0${titre}\u00a0»` };
}
