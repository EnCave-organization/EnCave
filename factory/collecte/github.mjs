// Écrit page/donnees/activite.json à partir de GitHub.
// Usage : node collecte/github.mjs [--jours 3]   (demande la commande `gh`, connectée au dépôt)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { versActivites } from "./regles.mjs";

const page = new URL("../page/", import.meta.url);
const projet = JSON.parse(readFileSync(new URL("projet.json", page), "utf8"));
const i = process.argv.indexOf("--jours");
const jours = i > 0 ? Number(process.argv[i + 1]) : 3;
if (!Number.isFinite(jours) || jours <= 0) throw new Error("--jours attend un nombre positif");
const depuis = new Date(Date.now() - jours * 86_400_000).toISOString();

const api = (chemin) => JSON.parse(execFileSync("gh", ["api", `repos/${projet.depot}/${chemin}`],
  { encoding: "utf8", maxBuffer: 1 << 28 }));

// Pages de 100, jusqu'à la première page incomplète ou au premier élément trop ancien.
function toutes(chemin, { cle, tropAncien = () => false } = {}) {
  const liste = [];
  for (let page = 1; ; page++) {
    const brut = api(`${chemin}${chemin.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    const lot = cle ? brut[cle] : brut;
    liste.push(...lot.filter((x) => !tropAncien(x)));
    if (lot.length < 100 || lot.some(tropAncien)) return liste;
  }
}

const prs = toutes("pulls?state=all&sort=updated&direction=desc", { tropAncien: (p) => p.updated_at < depuis })
  .map((p) => ({
    numero: p.number, titre: p.title, lien: p.html_url, branche: p.head.ref, fusion: p.merged_at,
    commits: toutes(`pulls/${p.number}/commits`).map((c) => ({
      sha: c.sha, date: c.commit.author.date, message: c.commit.message, parents: c.parents.length })),
    commentaires: toutes(`issues/${p.number}/comments`).map((c) => ({
      date: c.created_at, majLe: c.updated_at, auteur: c.user.login, corps: c.body })),
  }));
const executions = toutes(`actions/runs?created=${encodeURIComponent(`>=${depuis}`)}`, { cle: "workflow_runs" })
  .map((e) => ({ nom: e.name, branche: e.head_branch, sha: e.head_sha, resultat: e.conclusion, lien: e.html_url,
    debut: e.run_started_at, fin: e.updated_at }));

const activites = versActivites({ prs, executions }, projet).filter((a) => a.debut >= depuis);
writeFileSync(new URL("donnees/activite.json", page),
  `${JSON.stringify({ releveLe: new Date().toISOString(), source: "GitHub", activites }, null, 1)}\n`);
console.log(`${activites.length} activités depuis le ${depuis}, ${prs.length} PR.`);
