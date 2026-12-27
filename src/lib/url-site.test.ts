import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { adresseApp as adresseDesMessages } from "@/db/notifications";
import { adresseApp, urlDuSite } from "./url-site";

afterEach(() => vi.unstubAllEnvs());

describe("adresse publique du site", () => {
  it("part de l'adresse de production de Vercel, en https", () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "encave.exemple.test");
    expect(urlDuSite().href).toBe("https://encave.exemple.test/");
  });

  it("retombe sur localhost:3000 sans variable", () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(urlDuSite().href).toBe("http://localhost:3000/");
  });
});

describe("une seule adresse, pour les pages comme pour les messages", () => {
  const vercel = { VERCEL_PROJECT_PRODUCTION_URL: "site.example", VERCEL_BRANCH_URL: "branche.example" };

  it.each([
    ["ENCAVE_ADRESSE passe devant tout", { ...vercel, VERCEL_ENV: "preview", ENCAVE_ADRESSE: " https://dev.site.example/ " }, "https://dev.site.example"],
    ["un aperçu Vercel prend l'adresse de sa branche", { ...vercel, VERCEL_ENV: "preview" }, "https://branche.example"],
    ["la production garde l'adresse du projet", { ...vercel, VERCEL_ENV: "production" }, "https://site.example"],
    ["sans Vercel", {}, "http://localhost:3000"],
  ])("%s", (_, env, attendu) => {
    expect(adresseApp(env)).toBe(attendu);
    for (const cle of ["ENCAVE_ADRESSE", "VERCEL_ENV", "VERCEL_BRANCH_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) vi.stubEnv(cle, (env as Record<string, string>)[cle] ?? "");
    expect(urlDuSite().href).toBe(`${attendu}/`);
    expect(adresseDesMessages()).toBe(attendu);
  });
});

describe("robots.txt et sitemap.xml", () => {
  it("autorise tout sauf la cave, l'API, les liens visiteur, les pages merci et paiement du module, la connexion, l'inscription et les flux d'agenda", () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "encave.exemple.test");
    const r = robots();
    const regle = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(regle.userAgent).toBe("*");
    expect(regle.allow).toBe("/");
    expect(regle.disallow).toEqual(["/cave/", "/api/", "/v/", "/r/*/merci/", "/r/*/payer/", "/connexion", "/inscription", "/valider", "/premiers-pas/", "/flux/"]);
    expect(r.sitemap).toBe("https://encave.exemple.test/sitemap.xml");
  });

  it("liste l'accueil et le film de la démo", () => {
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "encave.exemple.test");
    expect(sitemap().map((e) => e.url)).toEqual(["https://encave.exemple.test/", "https://encave.exemple.test/demo"]);
  });
});
