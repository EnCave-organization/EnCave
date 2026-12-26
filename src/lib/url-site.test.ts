import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { urlDuSite } from "./url-site";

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
