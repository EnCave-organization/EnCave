import { expect, it, vi } from "vitest";
import { reserver } from "./actions";

vi.mock("next/navigation", () => ({
  redirect: (ou: string) => { throw new Error(ou); },
  notFound: () => { throw new Error("introuvable"); },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: () => new Headers(), cookies: () => ({ get: () => undefined, set: vi.fn() }) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/db/offres", () => ({ trouverCavePublique: () => ({ id: "1", langues: ["fr"], moduleDelaiMinSecondes: 0, moduleDelaiMaxMinutes: 60 }) }));
const reserverEnLigne = vi.hoisted(() => vi.fn<(...recu: unknown[]) => unknown>(() => ({ ok: false, refus: "conditions" })));
vi.mock("@/db/en-ligne", () => ({ adresseIp: () => "", cleFormulaire: () => "test", reserverEnLigne }));

it("offre changée par la cave : retour aux personnes, sans les anciennes options", async () => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ offre: "o", date: "2027-01-05", heure: "10:00", a: "2", o_ancienne: "2", site_web: "x" })) fd.set(k, v);
  await expect(reserver("cave", fd)).rejects.toThrow(/^\/r\/cave\?offre=o&date=2027-01-05&heure=10%3A00&a=2&erreur=conditions$/);
});

it.each([
  ["montré", "5000", 5000],
  ["sur devis", "", null],
  ["absent d'une page plus ancienne", undefined, undefined],
])("le total %s arrive à la réservation", async (_cas, total, attendu) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries({ offre: "o", date: "2027-01-05", heure: "10:00", a: "2", site_web: "x" })) fd.set(k, v);
  if (total !== undefined) fd.set("total", total);
  await expect(reserver("cave", fd)).rejects.toThrow("erreur=conditions");
  expect(reserverEnLigne).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ montantAffiche: attendu }), expect.anything());
});
