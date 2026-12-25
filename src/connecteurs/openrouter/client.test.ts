// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { converser, demanderJson, ErreurIA, transcrire } from "./client";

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
    expect(corps.reasoning).toEqual({ effort: "low" });
    // D-129 : le traitement reste en Europe.
    expect((appel.mock.calls[0] as unknown as [string])[0]).toBe("https://eu.openrouter.ai/api/v1/chat/completions");
  });
  it("sans clé, erreur claire ; refus du service : erreur claire", async () => {
    await expect(demanderJson({ ...base, cle: "" })).rejects.toBeInstanceOf(ErreurIA);
    const appel = vi.fn(async () => reponse({}, 402));
    await expect(demanderJson({ ...base, appel: appel as unknown as typeof fetch })).rejects.toThrow(/402/);
  });
  it("fournisseur saturé (429) : réessaie, puis répond ; une erreur définitive (400) ne réessaie pas", async () => {
    const attendre = vi.fn(async () => {});
    let n = 0;
    const appel = vi.fn(async () => (++n < 3 ? reponse({}, 429) : reponse({ choices: [{ message: { content: '{"ok":true}' } }] })));
    expect(await demanderJson({ ...base, delaiMs: 30_000, appel: appel as unknown as typeof fetch, attendre })).toEqual({ ok: true });
    expect(appel).toHaveBeenCalledTimes(3);
    expect(attendre).toHaveBeenCalledTimes(2);
    const refus = vi.fn(async () => reponse({}, 400));
    await expect(demanderJson({ ...base, delaiMs: 30_000, appel: refus as unknown as typeof fetch, attendre })).rejects.toThrow(/400/);
    expect(refus).toHaveBeenCalledTimes(1);
  });
  it("délai dépassé : « L'IA n'a pas répondu à temps »", async () => {
    const appel = vi.fn(async () => { throw new DOMException("timeout", "TimeoutError"); });
    await expect(demanderJson({ ...base, appel: appel as unknown as typeof fetch })).rejects.toThrow(/à temps/);
  });
});

describe("OpenRouter — conversation avec outils", () => {
  const reponse = (message: object) => new Response(JSON.stringify({ choices: [{ message }] }), { headers: { "Content-Type": "application/json" } });
  const base = { modele: "m", messages: [], outils: [{ type: "function" }], delaiMs: 1000, cle: "k" };

  it("envoie les outils avec les mêmes réglages de confidentialité ; le dernier tour les interdit", async () => {
    const appel = vi.fn(async () => reponse({ role: "assistant", content: "Bonjour" }));
    expect(await converser({ ...base, appel: appel as unknown as typeof fetch })).toMatchObject({ content: "Bonjour" });
    await converser({ ...base, sansOutil: true, appel: appel as unknown as typeof fetch });
    const corps = appel.mock.calls.map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));
    expect(corps[0]).toMatchObject({ tools: base.outils, tool_choice: "auto", provider: { data_collection: "deny", zdr: true } });
    expect(corps[1].tool_choice).toBe("none");
  });

  it("un appel d'outil sans texte est une réponse ; une réponse vide est une erreur", async () => {
    const outil = { role: "assistant", content: null, tool_calls: [{ id: "1", type: "function", function: { name: "x", arguments: "{}" } }] };
    expect(await converser({ ...base, appel: (async () => reponse(outil)) as unknown as typeof fetch })).toEqual(outil);
    await expect(converser({ ...base, appel: (async () => reponse({ role: "assistant", content: "" })) as unknown as typeof fetch })).rejects.toBeInstanceOf(ErreurIA);
  });
});

describe("OpenRouter — transcription", () => {
  const audio = new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" });
  const base = { modele: "v", audio, format: "webm", langue: "fr", motsCles: ["Cornalin"], delaiMs: 1000, cle: "k" };
  const reponse = (corps: unknown, status = 200) =>
    new Response(JSON.stringify(corps), { status, headers: { "Content-Type": "application/json" } });

  it("envoie l'audio en base64, le vocabulaire, sans conservation des données", async () => {
    const appel = vi.fn(async () => reponse({ text: " Bonjour " }));
    expect(await transcrire({ ...base, appel: appel as unknown as typeof fetch })).toBe("Bonjour");
    expect((appel.mock.calls[0] as unknown as [string])[0]).toBe("https://eu.openrouter.ai/api/v1/audio/transcriptions");
    const [url, init] = appel.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/audio\/transcriptions$/);
    const corps = JSON.parse(init.body as string);
    expect(corps.input_audio).toEqual({ data: "AQID", format: "webm" });
    expect(corps.keyterms).toEqual(["Cornalin"]);
    expect(corps.provider).toEqual({ data_collection: "deny", zdr: true });
  });

  it("rien entendu : erreur claire", async () => {
    const appel = vi.fn(async () => reponse({ text: "" }));
    await expect(transcrire({ ...base, appel: appel as unknown as typeof fetch })).rejects.toBeInstanceOf(ErreurIA);
  });
});
