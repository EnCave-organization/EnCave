import type { NextConfig } from "next";
import { HTML_LIMITED_BOT_UA_RE } from "next/dist/shared/lib/router/utils/html-bots";
import { withSentryConfig } from "@sentry/nextjs/config";
import { environnement } from "./src/lib/environnement";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Dit au suivi des erreurs s'il est sur encave.ch ou sur le dev (`src/lib/erreurs/`).
  env: { NEXT_PUBLIC_ENCAVE_ENV: environnement() ?? "" },
  // D-162 — Google n'accepte l'adresse canonique et les langues que dans le <head>. Next les envoie après, sauf à cette liste de robots, sans Googlebot : on l'ajoute.
  htmlLimitedBots: new RegExp(`${HTML_LIMITED_BOT_UA_RE.source}|Googlebot`, "i"),
  partialPrefetching: true,
  experimental: {
    // E1.6 : une photo réduite par le navigateur pèse moins de 1,5 Mo (REGLES_PHOTOS).
    serverActions: { bodySizeLimit: "2mb" },
  },
  // L'adresse de la cave seule mène aux réservations à venir, l'écran du quotidien
  // (campagne E5 du vigneron : « /cave/trois-murets » répondait « Page introuvable »).
  async redirects() {
    return [
      { source: "/cave/:slug", destination: "/cave/:slug/reservations", permanent: false },
      // La page « bientôt » de l'ancien site, la seule que Google connaissait à encave.ch le 26.12.2026.
      { source: "/coming-soon", destination: "/", permanent: true },
    ];
  },
  // E5.2 — Seul le module de réservation (`/r/…`) se place dans le site d'une cave ; le reste ne s'affiche jamais dans un cadre étranger.
  async headers() {
    return [
      // Le dev ne sort jamais dans les moteurs de recherche.
      ...(environnement() === "dev" ? [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] : []),
      { source: "/r/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      {
        source: "/((?!r/).*)",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      { source: "/module.js", headers: [{ key: "Cache-Control", value: "public, max-age=3600" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

/**
 * Suivi des erreurs : avec un jeton, le build envoie à Sentry de quoi retrouver la ligne de code, puis retire ces fichiers du site.
 * Sans jeton, la configuration reste telle quelle. Un envoi raté ne bloque jamais un déploiement.
 */
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      telemetry: false,
      silent: true,
      routeManifestInjection: false,
      errorHandler: (e) => console.warn("Sentry : lignes de code pas envoyées.", e.message),
    })
  : nextConfig;
