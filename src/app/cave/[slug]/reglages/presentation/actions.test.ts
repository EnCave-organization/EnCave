// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { enregistrerPresentation } from "@/db/page-cave";
import { ReglagePerime } from "@/domaine/caves/empreinte";
import { enregistrerPageCave } from "./actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "cave", langues: ["de", "fr"], histoire: { fr: "Depuis 1890.", de: "Seit 1890." } }) }));
vi.mock("@/db/page-cave", () => ({ enregistrerPresentation: vi.fn(async () => "apres") }));

const envoi = () => vi.mocked(enregistrerPresentation).mock.calls[0][1];
beforeEach(() => vi.clearAllMocks());

it("garde l'ordre des langues de la cave, ajoute les nouvelles à la fin et ignore une langue inconnue", async () => {
  const fd = new FormData();
  for (const l of ["fr", "en", "it", "de"]) fd.append("langues", l);
  expect(await enregistrerPageCave("cave", fd)).toEqual({ version: "apres" });
  expect(envoi().langues).toEqual(["de", "fr", "en"]);
});

it("la page a changé dans un autre onglet : rien n'est enregistré, et un formulaire sans version est refusé aussi", async () => {
  vi.mocked(enregistrerPresentation).mockRejectedValueOnce(new ReglagePerime());
  const fd = new FormData();
  fd.append("langues", "fr");
  expect(await enregistrerPageCave("cave", fd)).toEqual({ perimee: true });
  expect(vi.mocked(enregistrerPresentation).mock.calls[0][3]).toBe("");
});

it("les jours d'ouverture se rangent ; aucun jour coché s'enregistre comme pas dit ; un jour inventé est refusé", async () => {
  const jours = async (...choisis: string[]) => {
    vi.mocked(enregistrerPresentation).mockClear();
    const fd = new FormData();
    fd.append("langues", "fr");
    for (const j of choisis) fd.append("jours", j);
    return enregistrerPageCave("cave", fd);
  };
  await jours("6", "2", "6");
  expect(envoi().joursOuverture).toEqual([2, 6]);
  await jours();
  expect(envoi().joursOuverture).toBeNull();
  expect(await jours("8")).toEqual({ erreur: "Choisis les jours dans la liste." });
  expect(enregistrerPresentation).not.toHaveBeenCalled();
});

it("une langue décochée garde son histoire ; un champ vidé par la cave l'efface", async () => {
  const fd = new FormData();
  fd.append("langues", "fr");
  fd.append("histoire_fr", "");
  await enregistrerPageCave("cave", fd);
  expect(envoi().histoire).toMatchObject({ fr: "", de: "Seit 1890." });
});
