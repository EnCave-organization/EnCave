// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { enregistrerPresentation } from "@/db/page-cave";
import { enregistrerPageCave } from "./actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "cave", langues: ["de", "fr"], histoire: { fr: "Depuis 1890.", de: "Seit 1890." } }) }));
vi.mock("@/db/page-cave", () => ({ enregistrerPresentation: vi.fn(async () => undefined) }));

const envoi = () => vi.mocked(enregistrerPresentation).mock.calls[0][1];
beforeEach(() => vi.clearAllMocks());

it("garde l'ordre des langues de la cave, ajoute les nouvelles à la fin et ignore une langue inconnue", async () => {
  const fd = new FormData();
  for (const l of ["fr", "en", "it", "de"]) fd.append("langues", l);
  expect(await enregistrerPageCave("cave", fd)).toEqual({});
  expect(envoi().langues).toEqual(["de", "fr", "en"]);
});

it("une langue décochée garde son histoire ; un champ vidé par la cave l'efface", async () => {
  const fd = new FormData();
  fd.append("langues", "fr");
  fd.append("histoire_fr", "");
  await enregistrerPageCave("cave", fd);
  expect(envoi().histoire).toMatchObject({ fr: "", de: "Seit 1890." });
});
