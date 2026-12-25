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
  assert.deepEqual(lectures, ["bureaux/2026-12-25/x.json"]);
});

test("des lectures refusées après une première réussie ne passent pas pour du direct", async () => {
  let refus = null, titre = "Offre A";
  const lire = lecteur({
    list: async () => ({ entries: [{ path: "bureaux/github.json", size: 1 }] }),
    read: async () => { if (refus) throw refus; return { bytes: new TextEncoder().encode(JSON.stringify({ activites: [{ id: titre, agent: "ci", debut: a("10:00"), fin: a("10:10") }] })) }; },
  }, "bureaux");
  let minute = 0;
  const tour = () => lire(Date.parse(a("12:00")) + 60_000 * minute++);
  assert.equal((await tour()).echec, null);
  refus = { code: "rate_limited", retryAfterMs: 120_000 };
  const { echec, activites } = await tour();
  assert.deepEqual([echec, activites[0].id], [refus, "Offre A"]);
  // Le relevé GitHub peut changer sans changer de taille : il est relu chaque minute.
  refus = null; titre = "Offre B";
  assert.equal((await tour()).activites[0].id, "Offre B");
});

// Dossier de `n` threads, avec le fichier réuni ; `limite` : nombre de lectures permises avant un refus.
function partage(n, { limite = Infinity } = {}) {
  const contenu = {}, tous = {}, etat = { lectures: [], limite };
  for (let i = 0; i < n; i++) contenu[`2026-12-25/t${i}.json`] = JSON.stringify({ activites: [{ id: `t${i}`, agent: "codeur", debut: a("10:00"), fin: a("10:10") }] });
  for (const [c, t] of Object.entries(contenu)) tous[c] = { taille: t.length, contenu: JSON.parse(t) };
  contenu["threads.json"] = JSON.stringify(tous);
  contenu["github.json"] = JSON.stringify({ activites: [] });
  return { contenu, etat, fichiers: {
    list: async () => ({ entries: Object.entries(contenu).map(([c, t]) => ({ path: `bureaux/${c}`, isDirectory: false, size: t.length })) }),
    read: async (path) => {
      if (etat.lectures.push(path) > etat.limite) throw { code: "rate_limited", retryAfterMs: 30_000 };
      return { bytes: new TextEncoder().encode(contenu[path.slice(8)]) };
    } } };
}

test("à l'ouverture, deux lectures suffisent pour vingt threads", async () => {
  const { contenu, etat, fichiers } = partage(20), lire = lecteur(fichiers, "bureaux"), quand = Date.parse(a("12:00"));
  const { activites, echec } = await lire(quand);
  assert.deepEqual([activites.length, echec], [20, null]);
  assert.deepEqual(etat.lectures, ["bureaux/threads.json", "bureaux/github.json"]);
  // Un journal qui grossit ensuite est lu seul, sans rouvrir le reste.
  contenu["2026-12-25/t4.json"] = JSON.stringify({ activites: [{ id: "nouveau", agent: "codeur", debut: a("10:00"), fin: a("10:10") }] });
  etat.lectures = [];
  assert.ok((await lire(quand)).activites.some((x) => x.id === "nouveau"));
  assert.deepEqual(etat.lectures, ["bureaux/2026-12-25/t4.json"]);
});

test("fichier réuni absent ou en retard : les journaux arrivent par petits lots, et la page le sait", async () => {
  const { contenu, fichiers } = partage(5), lire = lecteur(fichiers, "bureaux"), quand = Date.parse(a("12:00"));
  contenu["threads.json"] = "{}";
  const premier = await lire(quand), second = await lire(quand);
  assert.deepEqual([premier.activites.length, premier.echec.code], [3, "suite"]);
  assert.deepEqual([second.activites.length, second.echec], [5, null]);
});

test("trois journaux abîmés n'empêchent pas de lire les suivants", async () => {
  const { contenu, fichiers } = partage(5), lire = lecteur(fichiers, "bureaux"), quand = Date.parse(a("12:00"));
  contenu["threads.json"] = "{}";
  for (const i of [0, 1, 2]) contenu[`2026-12-25/t${i}.json`] = "{ \"activ";
  await lire(quand);
  assert.deepEqual((await lire(quand)).activites.map((x) => x.id), ["t3", "t4"]);
});

test("quand Claude limite les lectures, la page garde ce qu'elle a et n'insiste pas", async () => {
  const { etat, fichiers } = partage(20, { limite: 1 }), lire = lecteur(fichiers, "bureaux");
  const { activites, echec } = await lire(Date.parse(a("12:00")));
  assert.deepEqual([activites.length, echec.code, etat.lectures.length], [20, "rate_limited", 2]);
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

test("le fichier réuni redonne chaque journal récent, avec sa taille en octets", () => {
  const partage = mkdtempSync(join(tmpdir(), "partage-"));
  const recent = new Date().toISOString().slice(0, 10), texte = JSON.stringify({ activites: [{ id: "é" }] });
  mkdirSync(join(partage, "bureaux", recent), { recursive: true });
  writeFileSync(join(partage, "bureaux", recent, "autre.json"), texte);
  assert.equal(spawnSync(process.execPath, [fileURLToPath(new URL("noter.mjs", import.meta.url)), "reunir"], { env: { ...process.env, FACTORY_PARTAGE: partage } }).status, 0);
  const tous = JSON.parse(readFileSync(join(partage, "bureaux", "threads.json"), "utf8"));
  assert.deepEqual(tous[`${recent}/autre.json`], { taille: Buffer.byteLength(texte), contenu: JSON.parse(texte) });
});

test("une mission oubliée ne prend pas le résultat de la suivante", () => {
  let l = commencer([], { ...base, agent: "codeur", texte: "A" }, a("10:00"));
  l = commencer(l, { ...base, agent: "codeur", texte: "B" }, a("11:10"));
  assert.deepEqual(terminer(l, { agent: "codeur" }, a("11:20")).map((x) => x.fin), [null, a("11:20")]);
  // Seule et longue, elle garde sa vraie fin.
  assert.equal(terminer(l.slice(0, 1), { agent: "codeur" }, a("11:20"))[0].fin, a("11:20"));
});
