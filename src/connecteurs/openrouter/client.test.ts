// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { demanderJson, ErreurIA } from "./client";

describe("OpenRouter", () => {
  const reponse = (corps: unknown, status = 200) =>
    new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });
  const base = { modele: "m", messages: [], nomSchema: "t", schema: {}, delaiMs: 1000, cle: "k" };

  it("refuse la collecte des données et demande du JSON", async () => {
    const appel = vi.fn(async () => reponse({ choices: [{ message: { content: '{"titre":"A","description":"B"}' } }] }));
    const r = await demanderJson({ ...base, appel: appel as unknown as typeof fetch });
    expect(r).toEqual({ titre: "A", description: "B" });
    const corps = JSON.parse((appel.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(corps.provider).toEqual({ data_collection: "deny", zdr: true });
    expect(corps.response_format.type).toBe("json_schema");
  });
  it("sans clé, erreur claire ; refus du service : erreur claire", async () => {
    await expect(demanderJson({ ...base, cle: "" })).rejects.toBeInstanceOf(ErreurIA);
    const appel = vi.fn(async () => reponse({}, 402));
    await expect(demanderJson({ ...base, appel: appel as unknown as typeof fetch })).rejects.toThrow(/402/);
  });
  it("délai dépassé : « L'IA n'a pas répondu à temps »", async () => {
    const appel = vi.fn(async () => { throw new DOMException("timeout", "TimeoutError"); });
    await expect(demanderJson({ ...base, appel: appel as unknown as typeof fetch })).rejects.toThrow(/à temps/);
  });
});
