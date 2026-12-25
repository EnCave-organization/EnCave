// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { enregistrerPresentation } from "@/db/page-cave";
import { enregistrerPageCave } from "./actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "cave", histoire: { fr: "Depuis 1890.", de: "Seit 1890." } }) }));
vi.mock("@/db/page-cave", () => ({ enregistrerPresentation: vi.fn(async () => undefined) }));

const envoi = () => vi.mocked(enregistrerPresentation).mock.calls[0][1];
beforeEach(() => vi.clearAllMocks());

it("lit les langues cochées, dans l'ordre, et ignore une langue inconnue", async () => {
  const fd = new FormData();
  for (const l of ["de", "it", "fr"]) fd.append("langues", l);
  expect(await enregistrerPageCave("cave", fd)).toEqual({});
  expect(envoi().langues).toEqual(["fr", "de"]);
});

it("une langue décochée garde son histoire ; un champ vidé par la cave l'efface", async () => {
  const fd = new FormData();
  fd.append("langues", "fr");
  fd.append("histoire_fr", "");
  await enregistrerPageCave("cave", fd);
  expect(envoi().histoire).toMatchObject({ fr: "", de: "Seit 1890." });
});
