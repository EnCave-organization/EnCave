// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const { del, list } = vi.hoisted(() => ({ del: vi.fn<(urls: string[]) => Promise<void>>(async () => undefined), list: vi.fn() }));
vi.mock("@vercel/blob", () => ({ del, list, put: vi.fn() }));
import { supprimerDossier } from "./stockage";

beforeEach(() => { del.mockClear(); list.mockReset(); });

it("supprime toutes les pages d'un dossier, listées avant la première suppression", async () => {
  list.mockResolvedValueOnce({ blobs: [{ url: "a" }, { url: "b" }], hasMore: true, cursor: "suite" }).mockResolvedValueOnce({ blobs: [{ url: "c" }], hasMore: false });
  await supprimerDossier("caves/1/");
  expect(list.mock.calls).toEqual([[{ prefix: "caves/1/", cursor: undefined }], [{ prefix: "caves/1/", cursor: "suite" }]]);
  expect(del.mock.calls).toEqual([[["a", "b"]], [["c"]]]);
  expect(list.mock.invocationCallOrder[1]).toBeLessThan(del.mock.invocationCallOrder[0]);
});

it("un dossier vide : aucune suppression", async () => {
  list.mockResolvedValueOnce({ blobs: [], hasMore: false });
  await supprimerDossier("caves/1/");
  expect(del).not.toHaveBeenCalled();
});
