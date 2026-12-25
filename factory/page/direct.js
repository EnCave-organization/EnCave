// Lit le dossier partagé du Project depuis la page, avec les droits de la personne qui regarde.
const MIN = 60_000;
export const SANS_NOUVELLES = 60 * MIN, TESTS_OUBLIES = 20 * MIN;

// Réunit les journaux des threads et le relevé GitHub en une seule liste.
export function fusionner(threads, github, maintenant) {
  const borner = (duree, detail) => (a) => {
    const limite = Date.parse(a.debut) + duree;
    return a.fin || maintenant < limite ? a : { ...a, fin: new Date(limite).toISOString(), detail };
  };
  // Un thread interrompu ne ferme pas son activité, et GitHub n'est pas relu après le dernier signalement du jour.
  const dites = threads.flatMap((f) => f.activites).map(borner(SANS_NOUVELLES, "Sans nouvelles depuis une heure"));
  // Ce qu'un agent a signalé lui-même remplace ce que GitHub laisse deviner du même travail.
  const devinees = (github?.activites ?? []).map(borner(TESTS_OUBLIES, "Résultat pas encore relu")).filter((a) => !(a.debutEstime && a.etat === "travail" && dites.some((d) =>
    d.agent === a.agent && (d.pr === undefined || d.pr === a.pr) && Date.parse(d.debut) < Date.parse(a.fin) && Date.parse(a.fin) <= (d.fin ? Date.parse(d.fin) + 2 * MIN : maintenant))));
  return [...dites, ...devinees].sort((a, b) => Date.parse(a.debut) - Date.parse(b.debut));
}

// `fichiers` est la capacité « files » de la page. Elle limite le nombre d'appels : le journal d'un thread, qui
// grossit à chaque signalement, n'est relu que si sa taille a changé. Un fichier qui ne passe pas ne bloque pas les
// autres : `echec` dit pourquoi il manque, et il est repris au tour suivant.
export function lecteur(fichiers, dossier) {
  const lus = new Map(); // chemin → { taille, contenu }
  return async (maintenant) => {
    const entrees = [];
    let cursor;
    do {
      const page = await fichiers.list({ path: dossier, recursive: true, ...(cursor ? { cursor } : {}) });
      entrees.push(...page.entries.filter((e) => !e.isDirectory && e.path.endsWith(".json")));
      cursor = page.cursor;
    } while (cursor);
    const depuis = new Date(maintenant - 4 * 24 * 60 * MIN).toISOString().slice(0, 10);
    const jourDe = (e) => e.path.match(/(\d{4}-\d{2}-\d{2})\/[^/]+$/)?.[1];
    const github = entrees.find((e) => e.path.endsWith("/github.json") || e.path === "github.json");
    const threads = entrees.filter((e) => jourDe(e) >= depuis);
    let echec = null;
    await Promise.all([...threads, ...(github ? [github] : [])].map(async (e) => {
      if (e !== github && lus.has(e.path) && lus.get(e.path).taille === e.size) return;
      try {
        const { bytes } = await fichiers.read(e.path);
        // La taille réellement lue : une lecture en retard sur la liste sera refaite.
        lus.set(e.path, { taille: bytes.length, contenu: JSON.parse(new TextDecoder().decode(bytes)) });
      } catch (erreur) {
        if (erreur.code === "not_granted") throw erreur;
        // Fichier en cours d'écriture ou effacé : rien d'anormal.
        if (!(erreur instanceof SyntaxError) && !["changed", "not_found"].includes(erreur.code)
          && !(echec?.retryAfterMs > (erreur.retryAfterMs ?? 0))) echec = erreur; // le plus long délai demandé l'emporte
      }
    }));
    if (echec && !lus.size) throw echec;
    return { echec, activites: fusionner(threads.flatMap((e) => lus.get(e.path)?.contenu ?? []), github && lus.get(github.path)?.contenu, maintenant) };
  };
}
