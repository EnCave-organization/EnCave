// Le journal d'un thread : ouvrir et fermer une activité. Aucun fichier ici : tout est testable.
import { SANS_NOUVELLES } from "../page/direct.js";

export function commencer(activites, { agent, texte, etat, pr, depot, thread }, quand) {
  return [...activites, {
    id: `${thread}-${agent}-${Date.parse(quand)}-${activites.length}`, agent, etat, thread,
    court: texte.length > 38 ? `${texte.slice(0, 37).trimEnd()}…` : texte, titre: texte, detail: "En cours",
    ...(pr ? { pr, lien: `https://github.com/${depot}/pull/${pr}` } : {}),
    debut: quand, fin: null,
  }];
}

// Ferme la plus ancienne mission ouverte de cet agent : la première lancée rend le plus souvent la première.
// Une mission que l'étage a déjà abandonnée passe après les autres.
export function terminer(activites, { agent, texte }, quand) {
  const ouverte = (a) => a.agent === agent && a.fin === null;
  const recente = activites.findIndex((a) => ouverte(a) && Date.parse(quand) - Date.parse(a.debut) < SANS_NOUVELLES);
  const i = recente >= 0 ? recente : activites.findLastIndex(ouverte);
  if (i < 0) return activites;
  return activites.with(i, { ...activites[i], fin: quand, detail: texte || "Terminé" });
}
