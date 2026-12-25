import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { preparer, etatA, livraisons, prochaineActivite, parJour, chemin } from "./simulation.js";
import { attribuerPlaces, COULOIR } from "./plan.js";

const T = (h) => Date.parse(`2026-01-01T${h}:00Z`);
const a = (agent, d, f, plus) => ({ agent, etat: "travail", debut: new Date(T(d)).toISOString(), fin: f && new Date(T(f)).toISOString(), ...plus });
const liste = preparer([a("x", "10:00", "10:30"), a("x", "10:10", "10:20"), a("y", "11:00", null),
  a("z", "10:00", "10:03", { etat: "livraison", livreeA: "2026-01-01T10:01:00Z" }), a("z", "10:02", "10:20")]);

test("l'activité la plus récente s'affiche, les autres se comptent", () => {
  const e = etatA(liste, T("10:15")).get("x");
  assert.equal(e.activite.t0, T("10:10"));
  assert.equal(e.enParallele, 1);
  assert.equal(etatA(liste, T("10:25")).get("x").enParallele, 0);
});
test("une livraison passe devant", () => assert.equal(etatA(liste, T("10:02")).get("z").activite.etat, "livraison"));
test("une activité sans fin continue", () => assert.ok(etatA(liste, T("23:00")).has("y")));
test("livraisons et saut des heures vides", () => {
  assert.equal(livraisons(liste, T("10:00")).length, 0);
  assert.equal(livraisons(liste, T("10:01")).length, 1);
  assert.equal(prochaineActivite(liste, T("10:40")), T("11:00"));
  assert.equal(prochaineActivite(liste, T("12:00")), null);
});
test("les jours suivent le fuseau du projet", () => {
  const l = preparer([{ agent: "x", debut: "2026-01-01T23:30:00Z", fin: null }]);
  assert.deepEqual([...parJour(l, "Europe/Zurich").keys()], ["2026-01-02"]);
});

test("une activité à cheval sur minuit est coupée entre les deux jours", () => {
  const l = preparer([{ agent: "x", debut: "2026-01-01T22:50:00Z", fin: "2026-01-01T23:20:00Z", livreeA: "2026-01-01T23:10:00Z" }]);
  const j = parJour(l, "Europe/Zurich"), minuit = Date.parse("2026-01-01T23:00:00Z");
  assert.deepEqual([...j].map(([cle, [p]]) => [cle, p.t0 < minuit, p.t1 === minuit, p.livree !== null]),
    [["2026-01-01", true, true, false], ["2026-01-02", false, false, true]]);
});
test("une activité ouverte s'arrête au relevé", () => {
  const l = preparer([a("x", "10:00", null)], T("11:00"));
  assert.ok(etatA(l, T("10:59")).has("x"));
  assert.ok(!etatA(l, T("11:00")).has("x"));
});

const lire = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const projet = lire("projet.json");
test("chaque agent a quatre places distinctes de celles des autres", () => {
  const places = [...attribuerPlaces(projet.equipe).values()];
  for (const sorte of ["travail", "pause"]) {
    assert.equal(new Set(places.map((p) => `${p[sorte].x},${p[sorte].z}`)).size, places.length, sorte);
  }
});
test("tout trajet reste sur des lignes droites et passe par les couloirs", () => {
  for (const p of attribuerPlaces(projet.equipe).values()) {
    for (const de of Object.values(p)) for (const vers of Object.values(p)) {
      const c = [[de.x, de.z], ...chemin(de, vers, COULOIR)];
      for (let i = 1; i < c.length; i++) assert.ok(c[i][0] === c[i - 1][0] || c[i][1] === c[i - 1][1], JSON.stringify(c));
    }
  }
});
test("un poste inconnu est refusé avec un message clair", () => {
  assert.throws(() => attribuerPlaces([{ id: "q", poste: "toit" }]), /q : poste « toit » inconnu/);
});
test("les données citent des agents et des états connus", () => {
  const ids = new Set(projet.equipe.map((x) => x.id));
  for (const f of ["donnees/activite.json", ...projet.exemples.map((e) => e.fichier)]) for (const x of lire(f).activites) {
    assert.ok(ids.has(x.agent), x.agent);
    assert.ok(["travail", "reunion", "livraison"].includes(x.etat), x.etat);
  }
});
