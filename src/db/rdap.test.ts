import { expect, it, vi } from "vitest";
import { controleRdap } from "./rdap";

it("espace les requêtes, reprend sur 429 et 503 et réutilise un résultat récent", async () => {
  const reponses = [new Response(null, { status: 429, headers: { "Retry-After": "8" } }), new Response(null, { status: 503 }), new Response(), new Response(null, { status: 404 })];
  const lire = vi.fn(async () => reponses.shift()!);
  const pauses: number[] = [];
  const cache = {};
  const verifier = controleRdap(cache, lire, async ms => { pauses.push(ms); });
  expect(await verifier("clos.ch")).toBe("enregistré");
  expect(await controleRdap(cache, lire)("clos.ch")).toBe("enregistré");
  expect(await verifier("vide.com")).toBe("non enregistré");
  expect(lire).toHaveBeenCalledTimes(4);
  expect(pauses).toEqual([8000, 4000, 1000]);
});

it("ne mémorise pas les résultats incertains et borne les reprises", async () => {
  const cache = {};
  const lire = vi.fn(async () => new Response(null, { status: 503 }));
  const pause = vi.fn(async () => {});
  expect(await controleRdap(cache, lire, pause)("clos.ch")).toBe("non vérifié");
  expect(cache).toEqual({});
  expect(lire).toHaveBeenCalledTimes(4);
  expect(pause.mock.calls).toEqual([[2000], [4000], [8000]]);
});

it("relit le registre après expiration du cache et respecte une date Retry-After", async () => {
  const maintenant = Date.UTC(2026, 11, 24);
  const horloge = vi.spyOn(Date, "now").mockReturnValue(maintenant);
  try {
    const cache = { "clos.ch": { etat: "enregistré" as const, le: maintenant - 86_400_000 } };
    const reponses = [
      new Response(null, { status: 429, headers: { "Retry-After": new Date(maintenant + 12_000).toUTCString() } }),
      new Response(null, { status: 404 }),
    ];
    const pause = vi.fn(async () => {});
    expect(await controleRdap(cache, async () => reponses.shift()!, pause)("clos.ch")).toBe("non enregistré");
    expect(pause).toHaveBeenCalledWith(12_000);
  } finally {
    horloge.mockRestore();
  }
});

it("se présente à rdap.org, qui refuse l'agent par défaut de Node", async () => {
  const lire = vi.fn<typeof fetch>(async () => new Response());
  expect(await controleRdap({}, lire)("clos.com")).toBe("enregistré");
  expect(lire.mock.calls[0][0]).toBe("https://rdap.org/domain/clos.com");
  expect(new Headers(lire.mock.calls[0][1]?.headers).get("User-Agent")).toBe("registre-domaines/1.0");
});
