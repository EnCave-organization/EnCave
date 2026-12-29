// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { prevenir } from "./actions";

// E2.4 — L'envoi : qui peut recevoir l'e-mail se décide au serveur, puis on revient à Fermetures.
const e = vi.hoisted(() => ({ validation: "validee", nouveaux: 2, deja: 0, inchanges: 0, recu: [] as unknown[], possible: false, envois: 0 }));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/navigation", () => ({ redirect: (adresse: string) => { throw new Error(adresse); } }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: (slug: string, partie: string) => { if (partie !== "gerer_reservations") throw new Error("mauvais droit"); return { id: "c", slug, validation: e.validation, demonstration: false }; } }));
vi.mock("@/app/envois", () => ({ envoyerBientot: () => { e.envois++; } }));
vi.mock("@/db/prevenir-fermeture", () => ({
  prevenirVisiteurs: async (cave: string, f: string, ids: string[], mot: string, possible: (email: string | null) => boolean) => {
    e.recu = [cave, f, ids, mot];
    e.possible = possible("anna@example.com");
    return { nouveaux: e.nouveaux, deja: e.deja, inchanges: e.inchanges };
  },
}));
beforeEach(() => Object.assign(e, { validation: "validee", nouveaux: 2, deja: 0, inchanges: 0, recu: [], possible: false, envois: 0 }));
afterEach(() => vi.unstubAllEnvs());

const envoyer = async (mode: string) => {
  for (const [cle, v] of Object.entries({ EMAILS_MODE: mode, BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test", EMAILS_ADRESSES_TEST: "essai@example.com" })) vi.stubEnv(cle, v);
  const fd = new FormData();
  fd.append("qui", "a");
  fd.append("qui", "b");
  fd.append("mot", "À bientôt");
  const { message } = (await prevenir("cave", "f", fd).catch((x: Error) => x)) as Error;
  return new URL(message, "https://x.test");
};

it("envoie aux cochés, avec le mot, et dit combien partent", async () => {
  const u = await envoyer("reel");
  expect(e.recu).toEqual(["c", "f", ["a", "b"], "À bientôt"]);
  expect(e.envois).toBe(1);
  expect(u.pathname).toBe("/cave/cave/agenda/fermetures");
  expect(Object.fromEntries(u.searchParams)).toEqual({ fait: "prevenus", rf: "2", f: "f" });
});

it.each([
  ["reel", "validee", true],
  ["test", "validee", true],
  ["essai", "validee", false],
  ["reel", "en_attente", false],
])("mode %s, cave %s : e-mail possible %s", async (mode, validation, possible) => {
  e.validation = validation;
  await envoyer(mode);
  expect(e.possible).toBe(possible);
});

it("un double toucher compte ceux que le premier a servis", async () => {
  Object.assign(e, { nouveaux: 0, deja: 2 });
  expect((await envoyer("reel")).searchParams.get("rf")).toBe("2");
});

it("personne à servir : l'écran le dit", async () => {
  Object.assign(e, { nouveaux: 0, deja: 0 });
  expect((await envoyer("reel")).searchParams.get("fait")).toBe("rien");
});

it("tous déjà prévenus depuis un autre écran, avec un autre mot : l'écran ne dit pas qu'un message part", async () => {
  Object.assign(e, { nouveaux: 0, deja: 0, inchanges: 2 });
  expect((await envoyer("reel")).searchParams.get("fait")).toBe("inchange");
});
