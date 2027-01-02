import { createTransport, defaultStackParser, NodeClient, type ErrorEvent } from "@sentry/nextjs";
import { DrizzleQueryError } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { codeDe, dejaSignalee, ecranDe, estDuBruit, evenementSur, messageSur, REGLAGES, sansValeurs } from "./evenement";

const PRIVE = /Marie|Favre|marie@|079|Jkf8Q2|bonjour|10\.0\.0\.7|secret/i;

describe("L'écran", () => {
  it.each([
    ["/cave/trois-murets/reservations", "/cave/trois-murets/reservations"],
    ["/cave/trois-murets/reservations/0197c2d4-1b7e-7c1a-9f00-3a5f0c9d1e2b", "/cave/trois-murets/reservations/[…]"],
    ["https://encave.ch/v/trois-murets/Jkf8Q2_xPz-71LmN0aBcDeF?lang=fr#x", "/v/trois-murets/[…]"],
    ["/r/trois-murets?email=marie@example.com", "/r/trois-murets"],
    ["/flux/trois-murets/Jkf8Q2/reservations.ics", "/flux/trois-murets/[…]/reservations.ics"],
    ["/r/Marie%20Favre", "/r/[…]"],
    ["", "/"],
  ])("%s donne %s", (adresse, attendu) => expect(ecranDe(adresse)).toBe(attendu));
});

describe("Le message", () => {
  it("une requête refusée par la base ne montre jamais ses valeurs", () => {
    const e = new DrizzleQueryError('insert into "visiteurs" ("nom", "email") values ($1, $2)', ["Marie Favre", "marie@example.com"], new Error("x"));
    expect(e.message).toMatch(PRIVE);
    expect(messageSur(e.message)).not.toMatch(PRIVE);
    expect(messageSur(e.message)).toContain("Failed query");
  });

  it.each([
    `invalid input syntax for type integer: "Marie Favre"`,
    `Unexpected token 'M', "Marie Favr"... is not valid JSON`,
    `Le visiteur « Marie Favre » est introuvable`,
    `Key (nom)=(Marie Favre) already exists.`,
    `Adresse refusée : marie@example.com`,
    `Numéro +41 79 123 45 67 ou 079 123 45 67 refusé`,
    `GET https://encave.ch/v/trois-murets/Jkf8Q2 a échoué`,
    `Erreur\nbonjour, je suis Marie Favre`,
    `Texte coupé : "Marie Favre, 079`,
    `valeur 'Marie Favre' refusée`,
    `"{"nom": Marie Favre}" is not valid JSON`,
    `Lien refusé : /v/trois-murets/Jkf8Q2_xPz`,
  ])("%s", (m) => expect(messageSur(m)).not.toMatch(PRIVE));

  it("garde ce qui sert à corriger", () => {
    expect(messageSur("Cannot read properties of undefined (reading 'prix')")).toBe("Cannot read properties of undefined (reading 'prix')");
    expect(messageSur("Minified React error #418; visit https://react.dev/errors/418")).toBe("Minified React error #418; visit […]");
    expect(messageSur("L'offre n'a pas d'horaire")).toBe("L'offre n'a pas d'horaire");
  });
});

it("l'événement part champ par champ : tout ce qui n'est pas prévu reste ici", () => {
  const plein = {
    type: undefined, event_id: "abc", platform: "javascript", environment: "dev", level: "error",
    message: "bonjour", server_name: "10.0.0.7", transaction: "/v/x/Jkf8Q2",
    user: { email: "marie@example.com", ip_address: "10.0.0.7" },
    request: { url: "https://encave.ch/v/x/Jkf8Q2", cookies: { s: "secret" }, headers: { cookie: "secret" }, data: "bonjour" },
    breadcrumbs: [{ message: "bonjour" }], extra: { corps: "bonjour" }, contexts: { nom: { nom: "Marie" } }, modules: { secret: "1" },
    tags: { ecran: "/v/x/[…]", origine: "navigateur", nom: "Marie" },
    exception: { values: [{ type: "Error", value: "refus de marie@example.com", mechanism: { type: "x", handled: true, data: { nom: "Marie" } }, stacktrace: { frames: [
      { filename: "https://encave.ch/_next/static/chunks/a1.js?dpl=secret", function: "f", lineno: 1, colno: 2, in_app: true, vars: { nom: "Marie" }, context_line: "bonjour", pre_context: ["bonjour"] },
      { filename: "https://encave.ch/v/x/Jkf8Q2", lineno: 3 },
    ] } }] },
    debug_meta: { images: [{ type: "sourcemap", code_file: "https://encave.ch/_next/static/chunks/a1.js", debug_id: "d1" }] },
  } as unknown as ErrorEvent;
  const sur = evenementSur(plein);
  expect(JSON.stringify(sur)).not.toMatch(PRIVE);
  expect(sur.exception!.values![0]).toEqual({ type: "Error", value: "refus de […]", stacktrace: { frames: [
    { filename: "https://encave.ch/_next/static/chunks/a1.js", function: "f", lineno: 1, colno: 2, in_app: true },
  ] } });
  expect(sur.tags).toEqual({ ecran: "/v/x/[…]", origine: "navigateur" });
  expect(sur.debug_meta!.images).toHaveLength(1);
});

describe("Une vraie erreur de la base, à travers le vrai client de Sentry", () => {
  // Le message recopie les valeurs, et Sentry prend « at Xxx (…) » pour une ligne de code, même au milieu d'une remarque.
  it.each([
    ["On fête le départ de notre avocat Marie Favre (50 ans)\nMerci"],
    ["Tisch at Marie (079 123 45 67)\nVielen Dank"],
    ["bonjour\n    at Marie Favre (secret:1:2)\n    at marie@example.com"],
    ["Apéro\n    at Marie (/node_modules/marie@example.com:1:2)\n    at Favre (node:favre:1:2)"],
    ["Apéro at Marie Favre (", "marie@example.com", "079 123 45 67)"],
  ])("%s", async (...valeurs) => {
    const envois: string[] = [];
    const client = new NodeClient({
      ...REGLAGES, dsn: "https://cle@o1.ingest.de.sentry.io/1", stackParser: defaultStackParser,
      transport: (o) => createTransport(o, async (q) => { envois.push(String(q.body)); return {}; }),
    });
    client.init();
    const e = new DrizzleQueryError('insert into "reservations" ("remarques") values ($1)', valeurs, new Error("x"));
    expect(e.stack).toMatch(PRIVE);
    client.captureException(sansValeurs(e));
    await client.flush(1000);
    expect(envois).toHaveLength(1);
    expect(envois[0]).toContain("Failed query: insert into reservations (remarques)");
    expect(envois[0]).toContain("node_modules");
    expect(envois[0]).not.toMatch(PRIVE);
  });
});

it("une longue lecture garde le nom de sa table, pas la liste de ses colonnes", () => {
  const colonnes = Array.from({ length: 29 }, () => '"une_colonne"').join(", ");
  expect(messageSur(`Failed query: select ${colonnes} from "reservations" where "reservations"."id" = $1 for update\nparams: Marie Favre`)).toBe(
    "Failed query: select … from reservations where reservations.id = $1 for update",
  );
});

it("une requête sur plusieurs lignes garde sa table et perd ses valeurs", () => {
  expect(messageSur("Failed query: \n  select nom\n  from registre_caves\n  where slug = $1\nparams: Marie Favre\nMerci")).toBe("Failed query: select nom from registre_caves where slug = $1");
});

it("la pile perd le message recopié, et l'erreur d'origine reste intacte", () => {
  const e = new TypeError("avocat Marie (/node_modules/favre:1:2)");
  const avant = e.stack;
  const copie = sansValeurs(e) as Error;
  expect(copie).toMatchObject({ name: "TypeError", message: e.message });
  expect(copie.stack).toMatch(/^TypeError\n\s+at /);
  expect(copie.stack).not.toMatch(PRIVE);
  expect(e.stack).toBe(avant);
  // Safari et Firefox : pas de message en tête, et un message court ne doit rien couper.
  const safari = Object.assign(new Error("x"), { stack: "max@https://a.ch/_next/x.js:1:2\nb@https://a.ch/_next/y.js:3:4" });
  expect((sansValeurs(safari) as Error).stack).toBe(safari.stack);
  expect(sansValeurs("texte")).toBe("texte");
});

it("le code de la base se lit à travers les causes, jamais un texte", () => {
  expect(codeDe(new Error("x", { cause: Object.assign(new Error("y"), { code: "23505" }) }))).toBe("23505");
  expect(codeDe({ code: "Marie Favre" })).toBeUndefined();
  expect(codeDe(null)).toBeUndefined();
});

it("le réseau coupé n'est pas une panne d'EnCave", () => {
  for (const m of ["Failed to fetch", "Load failed", "Failed to load chunk /_next/a.js"]) expect(estDuBruit(new TypeError(m))).toBe(true);
  for (const m of ["Upload failed", "Download failed"]) expect(estDuBruit(new Error(m))).toBe(false);
  expect(estDuBruit(new TypeError("x is not a function"))).toBe(false);
  expect(estDuBruit(null)).toBe(false);
});

it("la même erreur part une fois par dix minutes et par écran", () => {
  const e = new Error("panne");
  expect(dejaSignalee(e, "/a", 0)).toBe(false);
  expect(dejaSignalee(e, "/a", 60_000)).toBe(true);
  expect(dejaSignalee(e, "/b", 60_000)).toBe(false);
  expect(dejaSignalee(e, "/a", 600_000)).toBe(false);
});
