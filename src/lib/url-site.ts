type Env = Record<string, string | undefined>;

/**
 * L'adresse publique d'EnCave, sans barre à la fin : la seule règle, pour les pages, les e-mails, les QR et les retours de paiement.
 * `ENCAVE_ADRESSE` ; sinon, sur un aperçu Vercel (le dev), l'adresse de la branche ; sinon celle de production ; sinon localhost.
 */
export function adresseApp(env: Env = process.env): string {
  const voulue = env.ENCAVE_ADRESSE?.trim();
  if (voulue) return voulue.replace(/\/+$/, "");
  const hote = (env.VERCEL_ENV === "preview" && env.VERCEL_BRANCH_URL?.trim()) || env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return hote ? `https://${hote}` : "http://localhost:3000";
}

/** La même, pour composer une adresse : métadonnées de partage, robots.txt, sitemap, llms.txt, flux d'agenda. */
export const urlDuSite = (): URL => new URL(adresseApp());
