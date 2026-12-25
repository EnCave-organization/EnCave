import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { commencer, terminer } from "./journal.mjs";
import { fusionner, lecteur } from "../page/direct.js";

const base = { depot: "o/r", thread: "t1" };
const a = (h) => `2026-12-25T${h}:00.000Z`;

test("une mission s'ouvre puis se ferme avec son résultat", () => {
  const ouvertes = commencer([], { ...base, agent: "verificateur", texte: "Relit", pr: 12 }, a("10:00"));
  assert.equal(ouvertes[0].fin, null);
  assert.equal(ouvertes[0].lien, "https://github.com/o/r/pull/12");
  const [fermee] = terminer(ouvertes, { agent: "verificateur", texte: "OK" }, a("10:05"));
  assert.deepEqual([fermee.fin, fermee.detail], [a("10:05"), "OK"]);
});

test("fermer une mission jamais ouverte ne change rien", () => {
  assert.deepEqual(terminer([], { agent: "codeur" }, a("10:00")), []);
});

test("deux missions du même agent ont des identifiants distincts et se ferment une à une", () => {
  let l = commencer([], { ...base, agent: "codeur", texte: "A" }, a("10:00"));
  l = commencer(l, { ...base, agent: "codeur", texte: "B" }, a("10:00"));
  assert.notEqual(l[0].id, l[1].id);
  l = terminer(l, { agent: "codeur" }, a("10:10"));
  assert.deepEqual(l.map((x) => x.fin), [a("10:10"), null]);
});

test("une mission sans nouvelles s'arrête au bout d'une heure", () => {
  const thread = { activites: commencer([], { ...base, agent: "codeur", texte: "A" }, a("10:00")) };
  assert.equal(fusionner([thread], null, Date.parse(a("10:59")))[0].fin, null);
  assert.equal(fusionner([thread], null, Date.parse(a("12:00")))[0].fin, a("11:00"));
});

test("ce qu'un agent signale remplace l'estimation de GitHub, pas les tests ni les livraisons", () => {
  const dit = { id: "d", agent: "codeur", pr: 1, debut: a("10:00"), fin: a("10:30") };
  const github = { activites: [
    { id: "g0", agent: "codeur", pr: 2, etat: "travail", debutEstime: true, debut: a("10:06"), fin: a("10:20") },
    { id: "g1", agent: "codeur", pr: 1, etat: "travail", debutEstime: true, debut: a("10:05"), fin: a("10:20") },
    { id: "g2", agent: "codeur", etat: "travail", debutEstime: true, debut: a("11:00"), fin: a("11:20") },
    { id: "g3", agent: "ci", etat: "travail", debut: a("10:05"), fin: a("10:20") }] };
  assert.deepEqual(fusionner([{ activites: [dit] }], github, Date.parse(a("12:00"))).map((x) => x.id), ["d", "g3", "g0", "g2"]);
  // Lancé avant que la PR existe, l'agent n'a pas de numéro à donner : son créneau suffit.
  assert.deepEqual(fusionner([{ activites: [{ ...dit, pr: undefined }] }], github, Date.parse(a("12:00"))).map((x) => x.id), ["d", "g3", "g2"]);
});

test("la lecture passe outre un fichier à moitié écrit et ne relit pas les jours passés", async () => {
  const contenu = {
    "bureaux/2026-12-23/x.json": JSON.stringify({ activites: [{ id: "h", agent: "codeur", debut: "2026-12-24T10:00:00Z", fin: "2026-12-24T10:10:00Z" }] }),
    "bureaux/2026-12-25/y.json": "{ \"activ",
    "bureaux/github.json": JSON.stringify({ activites: [] }),
  };
  const lus = [];
  const fichiers = {
    list: async () => ({ entries: Object.keys(contenu).map((path) => ({ path, isDirectory: false })) }),
    read: async (p) => { lus.push(p); return { bytes: new TextEncoder().encode(contenu[p]) }; },
  };
  const lire = lecteur(fichiers, "bureaux");
  const quand = Date.parse(a("12:00"));
  assert.deepEqual((await lire(quand, "2026-12-25")).map((x) => x.id), ["h"]);
  await lire(quand, "2026-12-25");
  assert.equal(lus.filter((p) => p.includes("12-23")).length, 1);
});

test("des tests jamais relus ne tournent pas toute la nuit", () => {
  const github = { activites: [{ id: "c", agent: "ci", etat: "travail", debut: a("12:00"), fin: null }] };
  assert.equal(fusionner([], github, Date.parse(a("12:10")))[0].fin, null);
  assert.equal(fusionner([], github, Date.parse(a("18:00")))[0].fin, a("12:20"));
});

test("la commande ferme sa mission dans le fichier du jour où elle a commencé", () => {
  const partage = mkdtempSync(join(tmpdir(), "partage-")), local = mkdtempSync(join(tmpdir(), "local-"));
  mkdirSync(join(partage, "bureaux"));
  writeFileSync(join(partage, "bureaux", "github.json"), "{}"); // relevé récent : GitHub n'est pas appelé
  const noter = (...args) => spawnSync(process.execPath, [fileURLToPath(new URL("noter.mjs", import.meta.url)), ...args],
    { encoding: "utf8", env: { ...process.env, FACTORY_PARTAGE: partage, FACTORY_LOCAL: local } });
  assert.match(noter("fin", "codeur").stderr, /rien à fermer/);
  assert.equal(noter("debut", "codeur", "Corrige").status, 0);
  // La mission a commencé hier : on recule son début dans le journal du thread.
  const journal = join(local, "factory-thread.json"), contenu = JSON.parse(readFileSync(journal, "utf8"));
  contenu.activites[0].debut = "2026-01-02T12:00:00.000Z";
  writeFileSync(journal, JSON.stringify(contenu));
  assert.equal(noter("fin", "codeur", "Vert").status, 0);
  const jour = join(partage, "bureaux", "2026-01-02");
  const [mission] = JSON.parse(readFileSync(join(jour, readdirSync(jour)[0]), "utf8")).activites;
  assert.equal(mission.detail, "Vert");
  assert.ok(mission.fin);
  assert.notEqual(noter("debut", "inconnu", "x").status, 0);
});

test("une mission oubliée ne prend pas le résultat de la suivante", () => {
  let l = commencer([], { ...base, agent: "codeur", texte: "A" }, a("10:00"));
  l = commencer(l, { ...base, agent: "codeur", texte: "B" }, a("11:10"));
  assert.deepEqual(terminer(l, { agent: "codeur" }, a("11:20")).map((x) => x.fin), [null, a("11:20")]);
  // Seule et longue, elle garde sa vraie fin.
  assert.equal(terminer(l.slice(0, 1), { agent: "codeur" }, a("11:20"))[0].fin, a("11:20"));
});
