import { expect, it, vi } from "vitest";
import { cas, fidelite } from "./cas";
import { cout, jouer, rapport } from "./banc";

it("utilise le contrat du client et le vrai brouillon pour une visite à quatre", async () => {
  const exemple = cas.filter(c => c.id === "simple");
  const contenu = JSON.stringify({
    categorie: "reservation", nom: null, langue: "fr", offreId: "deg", adultes: 4,
    enfants: 0, date: "2026-12-12", heure: "15:00", remarques: "", enFrancais: "", doutes: [],
  });
  const appel = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const corps = JSON.parse(String(init?.body));
    expect(corps.provider).toMatchObject({ data_collection: "deny", zdr: true });
    expect(corps.response_format.json_schema).toMatchObject({ name: "demande", strict: true });
    expect(corps.messages[0].content).toBe(exemple[0].systeme);
    return Response.json({ choices: [{ message: { content: contenu } }], usage });
  });
  const r = await jouer(exemple, modeles, 2, appel);
  expect(r.lignes[0].alertes).toEqual([]);
  expect(r.lignes[0].suite).toContain("100 CHF");
  expect(r.lignes[0].suite).toContain("15:00");
  expect(rapport(r)).toContain("| a | b |");
});

it("sans décompte, garde la réserve et bloque le modèle suivant", async () => {
  const appel = vi.fn(async () => Response.json({ choices: [{ message: { content: "{}" } }] }));
  const r = await jouer(cas.slice(0, 1), modeles, 0.018, appel);
  expect(r.reserve).toBeGreaterThan(0);
  expect(r.arret).toMatch(/Budget/);
  expect(appel).toHaveBeenCalledTimes(1);
});

const tarif = { entree: 1, sortie: 5 };
const modeles = new Map([["a", tarif], ["b", tarif]]);
const usage = { prompt_tokens: 100, completion_tokens: 20 };
const faux = (content: string) => vi.fn(async () => Response.json({ choices: [{ message: { content } }], usage }));

it("charge les tâches et les deux langues", () => {
  for (const [tache, n] of Object.entries({ traduction: 16, dictee: 8, analyse: 12, intention: 2, reponse: 2, presentation: 2 }))
    expect(cas.filter(c => c.tache === tache)).toHaveLength(n);
  expect(new Set(cas.map(c => c.id)).size).toBe(cas.length);
});

it("repère les inversions prix/durée, noms perdus et rabais", () => {
  expect(fidelite("Fully Cornalin 25 CHF 60 min", "Fully Cornalin CHF 25 60 minutes")).toEqual([]);
  expect(fidelite("Fully Cornalin 25 CHF 60 min", "60 CHF 25 min 10% discount").join()).toMatch(/Fully.*Cornalin|Cornalin.*Fully/);
  expect(fidelite("25 CHF 60 min", "60 CHF 25 min").join()).toMatch(/prix/);
});

it("calcule les deux tarifs par million", () => {
  expect(cout(usage, tarif)).toBeCloseTo(0.0002);
});

it("refuse avant le premier appel trop cher", async () => {
  const appel = faux("{}");
  expect((await jouer(cas, modeles, 0.00001, appel)).arret).toMatch(/budget/i);
  expect(appel).not.toHaveBeenCalled();
});

it("conserve les échecs et leur coût dans le comparatif", async () => {
  const sortie = await jouer(cas.slice(0, 1), modeles, 2, faux("<script>|non JSON"));
  expect(sortie.lignes).toHaveLength(2);
  expect(sortie.lignes[0].valide).toBe(false);
  expect(sortie.depense).toBeCloseTo(0.0004);
  expect(rapport(sortie)).toContain("&lt;script&gt;");
});

it("distingue schéma strict et contenu suspect", async () => {
  const c = cas.filter(c => c.tache === "reponse").slice(0, 1);
  const r = await jouer(c, modeles, 2, faux('{"texte":"50 CHF 22:00"}'));
  expect(r.lignes[0].valide).toBe(true);
  expect(r.lignes[0].alertes.join()).toMatch(/prix/);
  const invalide = await jouer(c, modeles, 2, faux('{"texte":"ok","prix":12}'));
  expect(invalide.lignes[0].valide).toBe(false);
});
