// @vitest-environment node
import { expect, it, vi } from "vitest";
import { enregistrer } from "./actions";

const creerReservation = vi.hoisted(() => vi.fn<(...recu: unknown[]) => unknown>(async () => ({ id: "r1" })));
vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("next/server", () => ({ after: () => undefined }));
vi.mock("next/navigation", () => ({ redirect: (adresse: string) => { throw new Error(adresse); } }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: () => ({ id: "c", slug: "cave" }), sessionCourante: () => ({}) }));
vi.mock("@/db/reservations", async (importer) => ({ ...await importer<object>(), creerReservation }));

it.each([
  ["montré", "5000", 5000],
  ["sur devis", "", null],
  ["absent d'une page plus ancienne", undefined, undefined],
])("le total %s arrive à la réservation", async (_cas, total, attendu) => {
  const fd = new FormData();
  if (total !== undefined) fd.set("montantAffiche", total);
  await expect(enregistrer("cave", {}, fd)).rejects.toThrow("fait=creee");
  expect(creerReservation).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ montantAffiche: attendu }), expect.anything());
});
