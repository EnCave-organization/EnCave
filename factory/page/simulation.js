// Ce que fait l'équipe à un instant donné. Aucun affichage ici.
export const MIN = 60_000;

export function preparer(activites) {
  return activites
    .map((a) => ({ ...a, t0: Date.parse(a.debut), t1: a.fin ? Date.parse(a.fin) : Infinity,
      livree: a.livreeA ? Date.parse(a.livreeA) : null }))
    .sort((a, b) => a.t0 - b.t0);
}

// Pour chaque agent au travail : l'activité commencée en dernier, et combien d'autres tournent en parallèle.
export function etatA(activites, t) {
  const etat = new Map();
  for (const a of activites) {
    if (a.t0 > t) break;
    if (a.t1 <= t) continue;
    const avant = etat.get(a.agent);
    // Une livraison est brève : elle passe devant le travail de fond.
    const garde = avant?.activite.etat === "livraison" && a.etat !== "livraison";
    etat.set(a.agent, { activite: garde ? avant.activite : a, enParallele: avant ? avant.enParallele + 1 : 0 });
  }
  return etat;
}

export const livraisons = (activites, t) => activites.filter((a) => a.livree !== null && a.livree <= t);

// Prochain instant où quelqu'un travaille, pour sauter les heures vides.
export function prochaineActivite(activites, t) {
  return activites.find((a) => a.t0 > t)?.t0 ?? null;
}

export function parJour(activites, fuseau) {
  const cle = new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, dateStyle: "short" });
  const jours = new Map();
  for (const a of activites) {
    const j = cle.format(a.t0);
    if (!jours.has(j)) jours.set(j, []);
    jours.get(j).push(a);
  }
  return jours;
}

// Le chemin suit deux couloirs : H (z fixe) et V (x fixe). Chaque place connaît ses points d'accès jusqu'à l'un d'eux.
export function chemin(depart, arrivee, couloir) {
  if (depart === arrivee) return [];
  const a = depart.acces.at(-1), b = arrivee.acces.at(-1);
  const surH = (p) => p[1] === couloir.z;
  const coin = surH(a) === surH(b) ? [] : [[couloir.x, couloir.z]];
  return [...depart.acces, ...coin, ...[...arrivee.acces].reverse(), [arrivee.x, arrivee.z]];
}
