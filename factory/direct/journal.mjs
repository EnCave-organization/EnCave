// Le journal d'un thread : ouvrir et fermer une activité. Aucun fichier ici : tout est testable.
export function commencer(activites, { agent, texte, etat, pr, depot, thread }, quand) {
  return [...activites, {
    id: `${thread}-${agent}-${Date.parse(quand)}-${activites.length}`, agent, etat, thread,
    court: texte.length > 38 ? `${texte.slice(0, 37).trimEnd()}…` : texte, titre: texte, detail: "En cours",
    ...(pr ? { pr, lien: `https://github.com/${depot}/pull/${pr}` } : {}),
    debut: quand, fin: null,
  }];
}

// Ferme la plus ancienne activité ouverte de cet agent : c'est la première lancée qui rend la première, le plus souvent.
export function terminer(activites, { agent, texte }, quand) {
  const i = activites.findIndex((a) => a.agent === agent && a.fin === null);
  if (i < 0) return activites;
  return activites.with(i, { ...activites[i], fin: quand, detail: texte || "Terminé" });
}
