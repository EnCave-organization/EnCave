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

// `fichiers` est la capacité « files » de la page. Elle limite le nombre d'appels, surtout à l'ouverture : `threads.json`
// réunit les journaux de tous les threads. Un journal n'est lu à part que si sa taille a changé depuis, un à la fois.
// `echec` dit ce qui manque encore ; c'est repris au tour suivant.
const JOURNAUX_PAR_TOUR = 3;
export function lecteur(fichiers, dossier) {
  const lus = new Map(); // « jour/thread.json » → { taille, contenu }
  const essais = new Map(); // un journal illisible passe derrière ceux qu'on a moins essayés
  let github = null; // { taille, quand, contenu }
  const lire = async (chemin) => {
    const { bytes } = await fichiers.read(chemin);
    // La taille réellement lue : une lecture en retard sur la liste sera refaite.
    return { taille: bytes.length, contenu: JSON.parse(new TextDecoder().decode(bytes)) };
  };
  return async (maintenant) => {
    const entrees = [];
    let cursor;
    do {
      const page = await fichiers.list({ path: dossier, recursive: true, ...(cursor ? { cursor } : {}) });
      entrees.push(...page.entries.filter((e) => !e.isDirectory && e.path.endsWith(".json")));
      cursor = page.cursor;
    } while (cursor);
    const depuis = new Date(maintenant - 4 * 24 * 60 * MIN).toISOString().slice(0, 10);
    const cle = (e) => e.path.match(/\d{4}-\d{2}-\d{2}\/[^/]+$/)?.[0];
    const racine = (nom) => entrees.find((e) => e.path === nom || e.path.endsWith(`/${nom}`));
    const threads = entrees.filter((e) => cle(e)?.slice(0, 10) >= depuis);
    const changes = () => threads.filter((e) => lus.get(cle(e))?.taille !== e.size);

    let echec = null;
    // Quand Claude limite les lectures, on n'insiste pas : le reste attend le tour suivant.
    const essayer = async (faire) => {
      if (echec?.code === "rate_limited") return;
      try { await faire(); } catch (erreur) {
        if (erreur.code === "not_granted") throw erreur;
        // Fichier en cours d'écriture ou effacé : rien d'anormal.
        if (!(erreur instanceof SyntaxError) && !["changed", "not_found"].includes(erreur.code) && (!echec || erreur.code === "rate_limited")) echec = erreur;
      }
    };
    const reunis = racine("threads.json");
    if (reunis && changes().length > JOURNAUX_PAR_TOUR) await essayer(async () => {
      const { contenu } = await lire(reunis.path);
      for (const e of changes()) if (contenu[cle(e)]?.taille === e.size) lus.set(cle(e), contenu[cle(e)]);
    });
    const attendus = changes().sort((x, y) => (essais.get(cle(x)) ?? 0) - (essais.get(cle(y)) ?? 0));
    for (const e of attendus.slice(0, JOURNAUX_PAR_TOUR)) await essayer(async () => {
      essais.set(cle(e), (essais.get(cle(e)) ?? 0) + 1);
      lus.set(cle(e), await lire(e.path));
      essais.delete(cle(e));
    });
    // Le relevé GitHub peut changer sans changer de taille : relu au moins une fois par minute.
    const releve = racine("github.json");
    if (releve && (releve.size !== github?.taille || maintenant - github.quand >= MIN)) {
      await essayer(async () => { github = { ...await lire(releve.path), quand: maintenant }; });
    }
    if (echec && !lus.size && !github) throw echec;
    if (attendus.length > JOURNAUX_PAR_TOUR) echec ??= { code: "suite" };
    return { echec, activites: fusionner(threads.flatMap((e) => lus.get(cle(e))?.contenu ?? []), github?.contenu, maintenant) };
  };
}
