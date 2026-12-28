// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { interrogerBase } from "@/db/etat";
import { GET } from "./route";

vi.mock("@/db/etat", () => ({ interrogerBase: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));
// Comme le vrai : une réussite est gardée par clé, une erreur jamais.
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (cle: number) => Promise<unknown>) => {
    const garde = new Map<number, unknown>();
    return async (cle: number) => {
      if (!garde.has(cle)) garde.set(cle, await fn(cle));
      return garde.get(cle);
    };
  },
}));

const a = (heure: string) => vi.setSystemTime(new Date(`2027-01-15T${heure}:00Z`));
beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(interrogerBase).mockReset().mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("tout va bien : la base n'est réveillée qu'une fois par demi-heure", async () => {
  for (const h of ["10:00", "10:05", "10:25"]) {
    a(h);
    expect((await GET()).status).toBe(200);
  }
  expect(interrogerBase).toHaveBeenCalledTimes(1);
  a("10:30");
  expect(await (await GET()).text()).toBe("EnCave va bien.");
  expect(interrogerBase).toHaveBeenCalledTimes(2);
});

it("la base tombe : 503 à chaque passage, sans détail technique, puis 200 dès qu'elle revient", async () => {
  vi.mocked(interrogerBase).mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.1"));
  a("11:00");
  const r = await GET();
  expect([r.status, await r.text(), r.headers.get("cache-control")]).toEqual([503, "La base ne répond pas.", "no-store"]);
  a("11:05");
  expect((await GET()).status).toBe(503);
  vi.mocked(interrogerBase).mockResolvedValue(undefined);
  a("11:10");
  expect((await GET()).status).toBe(200);
});
