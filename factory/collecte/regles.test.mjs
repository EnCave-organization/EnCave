import test from "node:test";
import assert from "node:assert/strict";
import { versActivites, lireVerdict, agentDuCommit } from "./regles.mjs";

const projet = { collecte: {
  commits: [{ signature: "Claude Fable", agent: "chef" }], commitsParDefaut: "codeur",
  commentaires: [{ debut: "Relecture du vérificateur", agent: "verif" }, { auteur: "claude[bot]", agent: "bot" }],
  workflows: { CI: "ci" }, fusion: "chef", dureeMaxMinutes: { defaut: 15, codeur: 25 } } };
const pr = { numero: 7, titre: "T", lien: "https://x", branche: "b", fusion: "2026-01-01T11:00:00Z",
  commits: [{ sha: "s1", date: "2026-01-01T10:00:00Z", message: "Un\n\ncorps", parents: 1 }, { date: "2026-01-01T10:01:00Z", message: "Fusion", parents: 2 }],
  commentaires: [{ date: "2026-01-01T10:10:00Z", auteur: "sam", corps: "Relecture du vérificateur\n\n**Verdict : BLOQUANT**" },
    { date: "2026-01-01T10:12:00Z", auteur: "sam", corps: "Merci" }] };

test("une tâche commence à la trace précédente, avec un plafond", () => {
  const a = versActivites({ prs: [pr], executions: [] }, projet);
  assert.deepEqual(a.map((x) => [x.agent, x.debut.slice(11, 16), x.fin.slice(11, 16)]),
    [["codeur", "09:35", "10:00"], ["verif", "10:00", "10:10"], ["chef", "10:59", "11:02"]]);
  assert.equal(a[1].detail, "Verdict : bloquant");
});
test("les commits de fusion et les commentaires ordinaires sont ignorés", () => {
  assert.equal(versActivites({ prs: [{ ...pr, fusion: null }], executions: [] }, projet).length, 2);
});
test("un test en cours reste ouvert, un test sauté est ignoré", () => {
  const e = { nom: "CI", branche: "b", sha: "s1", lien: "https://y", debut: "2026-01-01T10:00:00Z", fin: "2026-01-01T10:05:00Z" };
  const a = versActivites({ prs: [{ ...pr, commits: [{ ...pr.commits[0], date: "2025-01-01T00:00:00Z" }], commentaires: [], fusion: null }],
    executions: [{ ...e, resultat: null }, { ...e, resultat: "skipped" }, { ...e, nom: "Autre", resultat: "success" }] }, projet);
  assert.deepEqual(a.filter((x) => x.agent === "ci").map((x) => [x.id, x.fin, x.pr]), [["ci-7-1767261600000", null, 7]]);
});
test("un robot commence à la création de son commentaire et finit à sa mise à jour", () => {
  const p = { collecte: { ...projet.collecte, commentaires: [{ auteur: "claude[bot]", agent: "bot", misAJour: true }] } };
  const c = { date: "2026-01-01T10:10:00Z", majLe: "2026-01-01T10:12:00Z", auteur: "claude[bot]", corps: "ok" };
  const [a] = versActivites({ prs: [{ ...pr, commits: [], fusion: null, commentaires: [c] }], executions: [] }, p);
  assert.deepEqual([a.debut.slice(11, 16), a.fin.slice(11, 16)], ["10:10", "10:12"]);
});
test("le verdict lu est l'annonce « Verdict », sinon la dernière en gras", () => {
  assert.equal(lireVerdict("T\n\n**Verdict : OK pour merge** (b)\n\n**Première relecture (a) : BLOQUANT**"), "OK");
  assert.equal(lireVerdict("T\n\n**Verdict : OK pour merge** (x). Le point BLOQUANT est corrigé"), "OK");
  assert.equal(lireVerdict("T\n\n**Première relecture (`a`) : BLOQUANT**, un point\n\n**Deuxième relecture : OK pour merge**"), "OK");
  assert.equal(lireVerdict("T\n\n**`BLOQUANT`** sur `a`"), "bloquant");
  assert.equal(lireVerdict("rien"), null);
});
test("la signature du commit désigne l'agent", () => {
  assert.equal(agentDuCommit({ message: "x\n\nCo-Authored-By: Claude Fable 5.2 <a>" }, projet.collecte), "chef");
  assert.equal(agentDuCommit({ message: "x" }, projet.collecte), "codeur");
});
