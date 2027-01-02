// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { ecrirePremiereOffre, PremiereOffreDejaLa } from "@/db/offres";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { dicterPremiereOffre, enregistrerHoraires, enregistrerPasCave, enregistrerPremiereOffre } from "./actions";

const acces = vi.hoisted(() => vi.fn());

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: acces }));
vi.mock("@/db/offres", async (original) => ({
  ...(await original<typeof import("@/db/offres")>()),
  ecrirePremiereOffre: vi.fn(),
  dicterOffre: vi.fn(async (_cave, audio, transcrire) => transcrire(audio, "webm")),
}));
vi.mock("@/db/limites", () => ({
  sousLimiteIA: (_cave: string, _appel: unknown, Erreur: new (m: string) => Error) => async () => {
    throw new Erreur("Limite atteinte.");
  },
}));

beforeEach(() => {
  acces.mockReset().mockResolvedValue({ id: "cave", ...REGLAGES_DEPART_CAVE, adresse: "Fully" });
});

it("D-205 — limite de l'heure atteinte : la première offre se remplit à la main, et la cave lit pourquoi", async () => {
  const fd = new FormData();
  fd.set("audio", new Blob(["voix"], { type: "audio/webm" }));
  expect(await dicterPremiereOffre("cave", fd)).toEqual({ erreur: "Limite atteinte. Tu peux réessayer ou remplir les champs toi-même." });
});

it("D-210 — la clé et le nouvel essai arrivent à l'écriture, et une offre déjà là s'ouvre", async () => {
  vi.mocked(ecrirePremiereOffre).mockRejectedValueOnce(new PremiereOffreDejaLa("o9"));
  const fd = new FormData();
  for (const [cle, valeur] of Object.entries({ titre: "Apéro", prix: "200", modePrix: "forfait_groupe", duree: "60", places: "8", cle: "k1", reessai: "1" })) fd.set(cle, valeur);
  expect(await enregistrerPremiereOffre("cave", {}, fd)).toEqual({ dejaLa: "/premiers-pas/cave/offre?offre=o9" });
  expect(ecrirePremiereOffre).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ modePrix: "forfait_groupe", prix: 20000 }), expect.objectContaining({ offreId: null, cle: "k1", reessai: true }));
});

it("D-210 — connexion expirée : les trois formulaires gardent la saisie au lieu de partir à la connexion", async () => {
  const fini = new Error("session");
  acces.mockRejectedValue(fini);
  const fd = new FormData();
  for (const envoi of [() => enregistrerPasCave("cave", {}, fd), () => enregistrerPremiereOffre("cave", {}, fd), () => enregistrerHoraires("cave", "o1", fd)]) await expect(envoi()).rejects.toBe(fini);
  expect(acces.mock.calls).toEqual(Array(3).fill(["cave", "module", null]));
});
