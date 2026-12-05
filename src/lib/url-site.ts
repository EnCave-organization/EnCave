/**
 * L'adresse publique du site : celle de production sur Vercel (https), sinon localhost.
 * Sert aux métadonnées de partage, à robots.txt et au sitemap.
 */
export function urlDuSite(): URL {
  const hote = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return new URL(hote ? `https://${hote}` : "http://localhost:3000");
}
