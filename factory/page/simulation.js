// Ce que fait l'équipe à un instant donné. Aucun affichage ici.
export const MIN = 60_000;

// Une activité encore ouverte s'arrête à `limite` : au-delà, on ne sait plus.
export function preparer(activites, limite = Infinity) {
  return activites
    .map((a) => ({ ...a, t0: Date.parse(a.debut), t1: a.fin ? Date.parse(a.fin) : Math.max(limite, Date.parse(a.debut)),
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
    etat.set(a.agent, { activite: garde ? avant.activite : a, enParallele: avant ? avant.enParallele + 1 : 0,
      toutes: [a, ...(avant?.toutes ?? [])] });
  }
  return etat;
}

export const livraisons = (activites, t) => activites.filter((a) => a.livree !== null && a.livree <= t);

// Prochain instant où quelqu'un travaille, pour sauter les heures vides.
export function prochaineActivite(activites, t) {
  return activites.find((a) => a.t0 > t)?.t0 ?? null;
}

// Une activité à cheval sur minuit est coupée : chaque jour en reçoit sa part.
export function parJour(activites, fuseau) {
  const format = new Intl.DateTimeFormat("en-CA", { timeZone: fuseau, dateStyle: "short" });
  const cle = (t) => format.format(t);
  const jours = new Map();
  const ranger = (a) => jours.set(cle(a.t0), [...(jours.get(cle(a.t0)) ?? []), a]);
  for (const a of activites) {
    let reste = a;
    while (Number.isFinite(reste.t1) && cle(reste.t0) !== cle(reste.t1 - 1) && reste.t1 > reste.t0) {
      const minuit = finDuJour(reste.t0, reste.t1, cle);
      const avant = (t) => t !== null && t < minuit;
      ranger({ ...reste, t1: minuit, livree: avant(reste.livree) ? reste.livree : null, suite: true });
      reste = { ...reste, t0: minuit, livree: avant(reste.livree) ? null : reste.livree };
    }
    ranger(reste);
  }
  for (const liste of jours.values()) liste.sort((a, b) => a.t0 - b.t0);
  return new Map([...jours].sort(([a], [b]) => (a < b ? -1 : 1)));
}

// Premier instant du jour suivant, cherché par moitiés : juste aussi les jours de changement d'heure.
function finDuJour(t0, t1, cle) {
  let bas = t0, haut = Math.min(t1, t0 + 26 * 60 * MIN);
  while (haut - bas > 1) {
    const milieu = Math.floor((bas + haut) / 2);
    if (cle(milieu) === cle(t0)) bas = milieu; else haut = milieu;
  }
  return haut;
}

// Le chemin suit deux couloirs : H (z fixe) et V (x fixe). Chaque place connaît ses points d'accès jusqu'à l'un d'eux.
export function chemin(depart, arrivee, couloir) {
  if (depart === arrivee) return [];
  const a = depart.acces.at(-1), b = arrivee.acces.at(-1);
  const surH = (p) => p[1] === couloir.z;
  const coin = surH(a) === surH(b) ? [] : [[couloir.x, couloir.z]];
  return [...depart.acces, ...coin, ...[...arrivee.acces].reverse(), [arrivee.x, arrivee.z]];
}
