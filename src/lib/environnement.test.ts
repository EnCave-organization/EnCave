import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import nextConfig from "../../next.config";
import { environnement, erreursReglages } from "./environnement";

afterEach(() => vi.unstubAllEnvs());

const BASE = { DATABASE_URL: "postgres://u:motdepasse@ep-a-pooler.eu.neon.tech/encave" };
const VERCEL = { ...BASE, VERCEL: "1", VERCEL_PROJECT_PRODUCTION_URL: "site.example" };
const PRODUCTION = { ...VERCEL, ENCAVE_ENV: "production", VERCEL_ENV: "production" };
const DEV = { ...VERCEL, ENCAVE_ENV: "dev", VERCEL_ENV: "preview", VERCEL_BRANCH_URL: "encave-git-main.vercel.example" };

describe("ENCAVE_ENV", () => {
  it.each([[undefined, null], ["", null], ["production", "production"], ["dev", "dev"]])("%s donne %s", (valeur, attendu) => {
    expect(environnement({ ENCAVE_ENV: valeur })).toBe(attendu);
  });

  it("une autre valeur arrête le build", () => {
    expect(() => environnement({ ENCAVE_ENV: "prod" })).toThrow("ENCAVE_ENV");
    expect(erreursReglages({ ENCAVE_ENV: "prod" })).toHaveLength(1);
  });
});

describe("contrôle des réglages", () => {
  it("ENCAVE_ENV absente : rien n'est contrôlé, comme avant la séparation", () => {
    expect(erreursReglages({ VERCEL: "1", VERCEL_ENV: "production", ENCAVE_DEMO: "oui", EMAILS_MODE: "reel", STRIPE_SECRET_KEY: "sk_live_x" })).toEqual([]);
  });

  it("les deux environnements bien réglés, et une machine sans Vercel : aucune erreur", () => {
    expect(erreursReglages({ ...PRODUCTION, EMAILS_MODE: "reel", PAIEMENTS_MODE: "reel", STRIPE_SECRET_KEY: "sk_live_x" })).toEqual([]);
    expect(erreursReglages({ ...DEV, ENCAVE_DEMO: "oui", EMAILS_MODE: "test", STRIPE_SECRET_KEY: "sk_test_x" })).toEqual([]);
    expect(erreursReglages({ ...DEV, ENCAVE_ADRESSE: "https://dev.site.example" })).toEqual([]);
    expect(erreursReglages({ ...PRODUCTION, NEXT_PUBLIC_SENTRY_DSN: "https://cle@o1.ingest.de.sentry.io/1" })).toEqual([]);
    expect(erreursReglages({ ...BASE, ENCAVE_ENV: "production" })).toEqual([]);
    expect(erreursReglages({ ...BASE, ENCAVE_ENV: "dev", EMAILS_MODE: "reel" })).toEqual([]);
  });

  it.each([
    ["Sentry hors d'Europe", { ...PRODUCTION, NEXT_PUBLIC_SENTRY_DSN: "https://cle@o1.ingest.us.sentry.io/1" }, "NEXT_PUBLIC_SENTRY_DSN"],
    ["production sur un aperçu", { ...PRODUCTION, VERCEL_ENV: "preview" }, "VERCEL_ENV"],
    ["production sur Vercel sans VERCEL_ENV", { ...PRODUCTION, VERCEL_ENV: undefined }, "VERCEL_ENV"],
    ["dev en production", { ...DEV, VERCEL_ENV: "production", ENCAVE_ADRESSE: "https://dev.site.example" }, "VERCEL_ENV"],
    ["production avec la démo ouverte", { ...PRODUCTION, ENCAVE_DEMO: "oui" }, "ENCAVE_DEMO"],
    ["dev avec des e-mails réels", { ...DEV, EMAILS_MODE: " reel " }, "EMAILS_MODE"],
    ["dev avec des paiements réels", { ...DEV, PAIEMENTS_MODE: "reel" }, "PAIEMENTS_MODE"],
    ["dev avec WhatsApp réel", { ...DEV, WHATSAPP_MODE: "reel" }, "WHATSAPP_MODE"],
    ["dev avec une clé Stripe réelle", { ...DEV, STRIPE_SECRET_KEY: " sk_live_secret" }, "STRIPE_SECRET_KEY"],
    ["pas de base", { ...PRODUCTION, DATABASE_URL: "" }, "DATABASE_URL"],
    ["dev dont les liens mèneraient à la production", { ...DEV, ENCAVE_ADRESSE: "https://site.example/" }, "ENCAVE_ADRESSE"],
    ["dev dont les liens mèneraient au www de la production", { ...DEV, ENCAVE_ADRESSE: "https://www.site.example" }, "ENCAVE_ADRESSE"],
    ["dev sans adresse à lui", { ...DEV, VERCEL_BRANCH_URL: undefined }, "ENCAVE_ADRESSE"],
    ["deux adresses de base qui ne mènent pas au même endroit", { ...PRODUCTION, DATABASE_URL_UNPOOLED: "postgres://u:motdepasse@ep-b.eu.neon.tech/encave" }, "DATABASE_URL_UNPOOLED"],
    ["une adresse directe vide", { ...PRODUCTION, DATABASE_URL_UNPOOLED: "" }, "DATABASE_URL_UNPOOLED"],
  ])("%s : une erreur, sans valeur secrète", (_, env, mot) => {
    const erreurs = erreursReglages(env);
    expect(erreurs).toHaveLength(1);
    expect(erreurs[0]).toContain(mot);
    expect(erreurs[0]).not.toMatch(/motdepasse|secret|neon/);
  });

  it("l'adresse directe et l'adresse du pool de la même base vont ensemble", () => {
    expect(erreursReglages({ ...PRODUCTION, DATABASE_URL_UNPOOLED: "postgres://u:motdepasse@ep-a.eu.neon.tech/encave?sslmode=require" })).toEqual([]);
  });

  it("toutes les erreurs sortent d'un coup", () => {
    expect(erreursReglages({ ...DEV, EMAILS_MODE: "reel", WHATSAPP_MODE: "reel" })).toHaveLength(2);
  });
});

describe("le dev reste hors des moteurs de recherche", () => {
  const partout = async () => (await nextConfig.headers!()).filter((h) => h.headers.some((x) => x.key === "X-Robots-Tag"));

  it("ENCAVE_ENV=dev : robots interdit tout, sitemap vide, en-tête sur toutes les pages", async () => {
    vi.stubEnv("ENCAVE_ENV", "dev");
    expect(robots()).toEqual({ rules: [{ userAgent: "*", disallow: "/" }] });
    expect(sitemap()).toEqual([]);
    expect(await partout()).toEqual([{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]);
  });

  it.each(["", "production"])("ENCAVE_ENV=« %s » : rien ne change", async (valeur) => {
    vi.stubEnv("ENCAVE_ENV", valeur);
    expect(robots().sitemap).toBeTruthy();
    expect(sitemap()).toHaveLength(2);
    expect(await partout()).toEqual([]);
  });
});
