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
    list: async () => ({ entries: Object.entries(contenu).map(([path, t]) => ({ path, isDirectory: false, size: t.length })) }),
    read: async (p) => { lus.push(p); return { bytes: new TextEncoder().encode(contenu[p]) }; },
  };
  const lire = lecteur(fichiers, "bureaux");
  const quand = Date.parse(a("12:00"));
  assert.deepEqual((await lire(quand)).activites.map((x) => x.id), ["h"]);
  await lire(quand);
  assert.equal(lus.filter((p) => p.includes("12-23")).length, 1);
});

test("un fichier inchangé n'est pas relu, un fichier refusé n'arrête pas les autres", async () => {
  const mission = (id) => JSON.stringify({ activites: [{ id, agent: "codeur", debut: a("10:00"), fin: a("10:10") }] });
  const contenu = { "bureaux/2026-12-25/x.json": mission("x"), "bureaux/2026-12-25/y.json": mission("y"), "bureaux/github.json": JSON.stringify({ activites: [] }) };
  let lectures = [], limite = true;
  const fichiers = {
    list: async () => ({ entries: Object.entries(contenu).map(([path, t]) => ({ path, isDirectory: false, size: t.length })) }),
    read: async (path) => {
      lectures.push(path);
      if (limite && path.endsWith("y.json")) throw { code: "rate_limited" };
      return { bytes: new TextEncoder().encode(contenu[path]) };
    },
  };
  const lire = lecteur(fichiers, "bureaux"), ids = async () => (await lire(Date.parse(a("12:00")))).activites.map((x) => x.id);
  assert.deepEqual(await ids(), ["x"]);
  limite = false; lectures = [];
  assert.deepEqual(await ids(), ["x", "y"]);
  assert.deepEqual(lectures, ["bureaux/2026-12-25/y.json", "bureaux/github.json"]);
  contenu["bureaux/2026-12-25/x.json"] = mission("x-bis"); lectures = [];
  assert.deepEqual((await ids()).sort(), ["x-bis", "y"]);
  assert.deepEqual(lectures, ["bureaux/2026-12-25/x.json", "bureaux/github.json"]);
});

test("des lectures refusées après une première réussie ne passent pas pour du direct", async () => {
  let refus = null, titre = "Offre A";
  const lire = lecteur({
    list: async () => ({ entries: [{ path: "bureaux/github.json", size: 1 }] }),
    read: async () => { if (refus) throw refus; return { bytes: new TextEncoder().encode(JSON.stringify({ activites: [{ id: titre, agent: "ci", debut: a("10:00"), fin: a("10:10") }] })) }; },
  }, "bureaux"), tour = () => lire(Date.parse(a("12:00")));
  assert.equal((await tour()).echec, null);
  refus = { code: "rate_limited", retryAfterMs: 120_000 };
  const { echec, activites } = await tour();
  assert.deepEqual([echec, activites[0].id], [refus, "Offre A"]);
  // Le relevé GitHub peut changer sans changer de taille : il est toujours relu.
  refus = null; titre = "Offre B";
  assert.equal((await tour()).activites[0].id, "Offre B");
});

test("plusieurs refus au même tour : le plus long délai l'emporte", async () => {
  const delais = { "bureaux/2026-12-25/x.json": 120_000, "bureaux/github.json": 30_000 };
  const lire = lecteur({
    list: async () => ({ entries: Object.keys(delais).map((path) => ({ path, size: 1 })) }),
    read: async (path) => { throw { code: "rate_limited", retryAfterMs: delais[path] }; },
  }, "bureaux");
  await assert.rejects(lire(Date.parse(a("12:00"))), { retryAfterMs: 120_000 });
});

test("rien de lisible : la lecture échoue avec sa raison", async () => {
  const lire = lecteur({ list: async () => ({ entries: [{ path: "bureaux/github.json", size: 2 }] }), read: async () => { throw { code: "unavailable" }; } }, "bureaux");
  await assert.rejects(lire(Date.parse(a("12:00"))), { code: "unavailable" });
});

test("des tests jamais relus ne tournent pas toute la nuit", () => {
  const github = { activites: [{ id: "c", agent: "ci", etat: "travail", debut: a("12:00"), fin: null }] };
  assert.equal(fusionner([], github, Date.parse(a("12:10")))[0].fin, null);
  assert.equal(fusionner([], github, Date.parse(a("18:00")))[0].fin, a("12:20"));
});

test("la commande ferme sa mission dans le fichier du jour où elle a commencé", () => {
  const partage = mkdtempSync(join(tmpdir(), "partage-")), local = mkdtempSync(join(tmpdir(), "local-"));
  mkdirSync(join(partage, "bureaux"));
  writeFileSync(join(partage, "bureaux", "github.releve"), ""); // relevé récent : GitHub n'est pas appelé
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
