// @vitest-environment node
import { expect, it, vi } from "vitest";
import { dicterPremiereOffre } from "./actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "cave" }) }));
vi.mock("@/db/offres", async (original) => ({
  ...(await original<typeof import("@/db/offres")>()),
  dicterOffre: vi.fn(async (_cave, audio, transcrire) => transcrire(audio, "webm")),
}));
vi.mock("@/db/limites", () => ({
  sousLimiteIA: (_cave: string, _appel: unknown, Erreur: new (m: string) => Error) => async () => {
    throw new Erreur("Limite atteinte.");
  },
}));

it("D-205 — limite de l'heure atteinte : la première offre se remplit à la main, et la cave lit pourquoi", async () => {
  const fd = new FormData();
  fd.set("audio", new Blob(["voix"], { type: "audio/webm" }));
  expect(await dicterPremiereOffre("cave", fd)).toEqual({ erreur: "Limite atteinte. Tu peux réessayer ou remplir les champs toi-même." });
});
