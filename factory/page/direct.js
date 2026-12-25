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

// `fichiers` est la capacité « files » de la page. Un fichier d'avant-hier ou plus vieux n'est lu qu'une fois.
export function lecteur(fichiers, dossier) {
  const cache = new Map();
  const lire = async (chemin) => JSON.parse(new TextDecoder().decode((await fichiers.read(chemin)).bytes));
  return async (maintenant, aujourdhui) => {
    const entrees = [];
    let cursor;
    do {
      const page = await fichiers.list({ path: dossier, recursive: true, ...(cursor ? { cursor } : {}) });
      entrees.push(...page.entries.filter((e) => !e.isDirectory && e.path.endsWith(".json")));
      cursor = page.cursor;
    } while (cursor);
    // Une mission commencée hier peut encore se fermer : on ne garde en mémoire que les jours d'avant.
    const hier = new Date(Date.parse(`${aujourdhui}T12:00:00Z`) - 24 * 60 * MIN).toISOString().slice(0, 10);
    const depuis = new Date(maintenant - 4 * 24 * 60 * MIN).toISOString().slice(0, 10);
    const jourDe = (e) => e.path.match(/(\d{4}-\d{2}-\d{2})\/[^/]+$/)?.[1];
    const github = entrees.find((e) => e.path.endsWith("/github.json") || e.path === "github.json");
    const threads = await Promise.all(entrees.filter((e) => jourDe(e) >= depuis).map(async (e) => {
      if (jourDe(e) < hier && cache.has(e.path)) return cache.get(e.path);
      try {
        const contenu = await lire(e.path);
        cache.set(e.path, contenu);
        return contenu;
      } catch (erreur) {
        // Fichier en cours d'écriture : on garde la dernière lecture jusqu'au prochain passage.
        if (cache.has(e.path) && !["rate_limited", "not_granted"].includes(erreur.code)) return cache.get(e.path);
        if (erreur instanceof SyntaxError || erreur.code === "changed" || erreur.code === "not_found") return { activites: [] };
        throw erreur;
      }
    }));
    if (github) try { cache.set("github", await lire(github.path)); } catch (erreur) { if (["rate_limited", "not_granted"].includes(erreur.code)) throw erreur; }
    return fusionner(threads, cache.get("github"), maintenant);
  };
}
