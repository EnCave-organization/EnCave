// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { sansCave } from "@/db/client";
import { GET } from "./route";

vi.mock("@/db/client", () => ({ sansCave: vi.fn() }));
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
  vi.mocked(sansCave).mockReset().mockResolvedValue(undefined);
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
  expect(sansCave).toHaveBeenCalledTimes(1);
  a("10:30");
  expect(await (await GET()).text()).toBe("EnCave va bien.");
  expect(sansCave).toHaveBeenCalledTimes(2);
});

it("la base tombe : 503 à chaque passage, sans détail technique, puis 200 dès qu'elle revient", async () => {
  vi.mocked(sansCave).mockRejectedValue(new Error("connect ECONNREFUSED 10.0.0.1"));
  a("11:00");
  const r = await GET();
  expect([r.status, await r.text(), r.headers.get("cache-control")]).toEqual([503, "La base ne répond pas.", "no-store"]);
  a("11:05");
  expect((await GET()).status).toBe(503);
  vi.mocked(sansCave).mockResolvedValue(undefined);
  a("11:10");
  expect((await GET()).status).toBe(200);
});

it("une base muette compte comme une panne après 8 secondes", async () => {
  vi.mocked(sansCave).mockReturnValue(new Promise(() => {}));
  a("12:00");
  const r = GET();
  await vi.advanceTimersByTimeAsync(8_000);
  expect((await r).status).toBe(503);
});

it("une réponse arrivée trop tard n'est pas gardée : le passage suivant redemande à la base", async () => {
  vi.mocked(sansCave).mockImplementation(() => new Promise((ok) => setTimeout(ok, 12_000)) as never);
  a("13:00");
  const premier = GET();
  await vi.advanceTimersByTimeAsync(12_000);
  expect((await premier).status).toBe(503);
  const second = GET();
  await vi.advanceTimersByTimeAsync(12_000);
  expect((await second).status).toBe(503);
  expect(sansCave).toHaveBeenCalledTimes(2);
});
