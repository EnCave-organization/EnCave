// @vitest-environment node
import { expect, it, vi } from "vitest";
import { enregistrerIncompatibles } from "./calendrier-actions";

const definirIncompatibles = vi.hoisted(() => vi.fn<(...recu: unknown[]) => unknown>(async () => undefined));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/server", () => ({ after: () => undefined }));
vi.mock("next/navigation", () => ({ redirect: (adresse: string) => { throw new Error(adresse); } }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: () => ({ id: "c", slug: "cave" }), sessionCourante: () => ({}) }));
vi.mock("@/db/calendrier", async (importer) => ({ ...await importer<object>(), definirIncompatibles }));

it.each([
  ["deux offres", "u,v", ["u", "v"]],
  ["aucune", "", []],
  ["absentes d'une page plus ancienne", undefined, undefined],
])("les offres que montrait l'écran arrivent à l'enregistrement : %s", async (_cas, affichees, attendu) => {
  const fd = new FormData();
  fd.append("incompatibles", "w");
  if (affichees !== undefined) fd.set("affichees", affichees);
  await expect(enregistrerIncompatibles("cave", "o", fd)).rejects.toThrow("fait=incompatibles");
  expect(definirIncompatibles).toHaveBeenLastCalledWith("c", "o", ["w"], undefined, attendu);
});
