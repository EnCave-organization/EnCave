// Lit un dépôt GitHub et en tire des activités. Demande la commande `gh`, connectée au dépôt.
// Usage direct : node collecte/github.mjs [--jours 3], écrit page/donnees/activite.json.
import { execFile } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { versActivites } from "./regles.mjs";

const executer = promisify(execFile);

// `avant` est le relevé précédent : une PR qui n'a pas bougé depuis n'est pas relue.
export async function relever(projet, { jours, avant = null }) {
  const depuis = new Date(Date.now() - jours * 86_400_000).toISOString();
  const api = async (chemin) => JSON.parse((await executer("gh", ["api", `repos/${projet.depot}/${chemin}`],
    { maxBuffer: 1 << 28, timeout: 30_000 })).stdout);

  // Pages de 100, jusqu'à la première page incomplète ou au premier élément trop ancien.
  async function toutes(chemin, { cle, tropAncien = () => false } = {}) {
    const liste = [];
    for (let page = 1; ; page++) {
      const brut = await api(`${chemin}${chemin.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
      const lot = cle ? brut[cle] : brut;
      liste.push(...lot.filter((x) => !tropAncien(x)));
      if (lot.length < 100 || lot.some(tropAncien)) return liste;
    }
  }

  const [liste, runs] = await Promise.all([
    toutes("pulls?state=all&sort=updated&direction=desc", { tropAncien: (p) => p.updated_at < depuis }),
    toutes(`actions/runs?created=${encodeURIComponent(`>=${depuis}`)}`, { cle: "workflow_runs" }),
  ]);
  const rendentUnAvis = new Set(projet.collecte.commentaires.filter((r) => r.auteur && !r.misAJour).map((r) => r.auteur));
  const lirePr = async (p) => {
    const connue = avant?.prs?.find((x) => x.numero === p.number && x.majLe === p.updated_at);
    if (connue) return connue;
    const [commits, commentaires, avis] = await Promise.all([
      toutes(`pulls/${p.number}/commits`), toutes(`issues/${p.number}/comments`), toutes(`pulls/${p.number}/reviews`)]);
    return {
      numero: p.number, titre: p.title, lien: p.html_url, majLe: p.updated_at, fusion: p.merged_at,
      commits: commits.map((c) => ({
        sha: c.sha, date: c.commit.author.date, message: reduire(c.commit.message), parents: c.parents.length })),
      commentaires: commentaires.map((c) => ({
        date: c.created_at, majLe: c.updated_at, auteur: c.user.login, corps: annonces(c.body) }))
        // Une review sans texte accompagne des remarques sur les lignes : seule celle qui conclut compte.
        // Un robot qui met à jour un commentaire (`misAJour`) est déjà suivi par lui.
        .concat(avis.filter((a) => a.body && a.submitted_at && rendentUnAvis.has(a.user.login)).map((a) => ({
          date: a.submitted_at, majLe: a.submitted_at, auteur: a.user.login, corps: annonces(a.body) }))),
    };
  };
  const prs = [];
  for (let i = 0; i < liste.length; i += 6) prs.push(...await Promise.all(liste.slice(i, i + 6).map(lirePr)));
  const executions = runs
    .map((e) => ({ nom: e.name, branche: e.head_branch, sha: e.head_sha, resultat: e.conclusion, lien: e.html_url,
      debut: e.run_started_at, fin: e.updated_at }));
  const activites = versActivites({ prs, executions }, projet).filter((a) => a.debut >= depuis);
  return { releveLe: new Date().toISOString(), source: "GitHub", activites, prs };
}

// On ne garde que ce que les règles lisent : la première ligne, les signatures, les annonces en gras.
const reduire = (message) => message.split("\n").filter((l, i) => i === 0 || l.startsWith("Co-Authored-By:")).join("\n");
const annonces = (corps) => corps.split("\n").filter((l, i) => i === 0 || l.startsWith("**")).map((l) => l.slice(0, 200)).join("\n");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const page = new URL("../page/", import.meta.url);
  const projet = JSON.parse(readFileSync(new URL("projet.json", page), "utf8"));
  const i = process.argv.indexOf("--jours");
  const jours = i > 0 ? Number(process.argv[i + 1]) : 3;
  if (!Number.isFinite(jours) || jours <= 0) throw new Error("--jours attend un nombre positif");
  const { prs, ...releve } = await relever(projet, { jours });
  writeFileSync(new URL("donnees/activite.json", page), `${JSON.stringify(releve, null, 1)}\n`);
  console.log(`${releve.activites.length} activités, ${prs.length} PR.`);
}
