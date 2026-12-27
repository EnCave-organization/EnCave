// @vitest-environment node
/** Le tri des déploiements Vercel : code 0 = sauter, code 1 = construire. */
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
let depot;
const sha = {};
const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...a], { cwd: depot, encoding: "utf8" }).trim();
function commit(nom, ...fichiers) {
  for (const f of fichiers) {
    mkdirSync(join(depot, f, ".."), { recursive: true });
    writeFileSync(join(depot, f), nom);
  }
  git("add", "-A");
  git("commit", "-qm", nom);
  sha[nom] = git("rev-parse", "HEAD");
}
/** Lance la vraie commande de vercel.json, sur le commit demandé. */
function code(commitCourant, branche, precedent) {
  git("checkout", "-q", sha[commitCourant]);
  const env = { PATH: process.env.PATH, VERCEL_GIT_COMMIT_REF: branche };
  if (precedent !== undefined) env.VERCEL_GIT_PREVIOUS_SHA = precedent;
  return spawnSync("sh", ["-c", vercel.ignoreCommand], { cwd: depot, env }).status;
}

beforeAll(() => {
  depot = mkdtempSync(join(tmpdir(), "encave-deploiement-"));
  git("init", "-q");
  cpSync("scripts/sauter-deploiement.sh", join(depot, "scripts/sauter-deploiement.sh"));
  commit("depart", "src/a.ts");
  commit("code", "src/a.ts");
  commit("doc", "docs/x.txt", "caves/y.csv", ".claude/z.json", ".github/ci.yml", "factory/f.ts", "src/LISEZMOI.md");
});
afterAll(() => rmSync(depot, { recursive: true, force: true }));

it("vercel.json déploie main et production, rien d'autre, avec une commande assez courte", () => {
  expect(vercel.git.deploymentEnabled).toEqual({ "**": false, main: true, production: true });
  expect(vercel.ignoreCommand.length).toBeLessThanOrEqual(256);
});

it("sur main : saute si seule la documentation a changé depuis le dernier déploiement", () => {
  expect(code("doc", "main", sha.code)).toBe(0);
});

it("sur main : construit si du code a changé depuis le dernier déploiement, même avant une doc", () => {
  expect(code("doc", "main", sha.depart)).toBe(1);
  expect(code("code", "main", sha.depart)).toBe(1);
});

it("sur main : construit sans point de comparaison, ou sur un redéploiement voulu", () => {
  expect(code("doc", "main")).toBe(1);
  expect(code("doc", "main", "")).toBe(1);
  expect(code("doc", "main", "0123456789012345678901234567890123456789")).toBe(1);
  expect(code("doc", "main", sha.doc)).toBe(1);
});

it("sur production : construit toujours", () => {
  expect(code("doc", "production", sha.code)).toBe(1);
});
