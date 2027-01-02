/**
 * Une seule application Vercel, deux environnements : `production` (encave.ch) et `dev` (la branche `main`), chacun sa base.
 * `ENCAVE_ENV` dit lequel. Absente : aucun environnement déclaré, rien n'est contrôlé et rien ne change.
 */
import { adresseApp } from "./url-site";

type Env = Record<string, string | undefined>;
export const ENVIRONNEMENTS = ["production", "dev"] as const;
export type Environnement = (typeof ENVIRONNEMENTS)[number];

export function environnement(env: Env = process.env): Environnement | null {
  const valeur = env.ENCAVE_ENV?.trim();
  if (!valeur) return null;
  const connu = ENVIRONNEMENTS.find((e) => e === valeur);
  if (!connu) throw new Error("ENCAVE_ENV doit valoir « production » ou « dev », ou ne pas être posée.");
  return connu;
}

/** L'hôte et le nom de la base. Neon ajoute « -pooler » à l'hôte de l'adresse du pool : c'est la même base. */
function cible(adresse: string): string | null {
  const u = URL.parse(adresse);
  return u && u.host.replace("-pooler.", ".") + u.pathname;
}

/** Ce qui ne va pas dans les réglages, avant de toucher à la base. Nomme les variables, jamais leur valeur. */
export function erreursReglages(env: Env): string[] {
  let voulu: Environnement | null;
  try {
    voulu = environnement(env);
  } catch (e) {
    return [(e as Error).message];
  }
  if (!voulu) return [];

  const erreurs: string[] = [];
  const surVercel = !!(env.VERCEL || env.VERCEL_ENV);
  if (surVercel && (voulu === "production") !== (env.VERCEL_ENV === "production")) {
    erreurs.push(`ENCAVE_ENV vaut « ${voulu} », mais VERCEL_ENV vaut « ${env.VERCEL_ENV ?? ""} ». « production » va avec le déploiement Production, « dev » avec Preview.`);
  }
  if (!env.DATABASE_URL?.trim()) {
    erreurs.push("ENCAVE_ENV est posée, mais DATABASE_URL manque.");
  } else if (env.DATABASE_URL_UNPOOLED !== undefined && cible(env.DATABASE_URL_UNPOOLED) !== cible(env.DATABASE_URL)) {
    // Sinon le build prépare une base et l'application en sert une autre.
    erreurs.push("DATABASE_URL et DATABASE_URL_UNPOOLED ne mènent pas à la même base.");
  }
  const sentry = env.NEXT_PUBLIC_SENTRY_DSN?.trim();
  if (sentry && !URL.parse(sentry)?.hostname.endsWith(".de.sentry.io")) {
    // La région se choisit à l'ouverture du compte, sans retour possible : la politique de confidentialité promet Francfort.
    erreurs.push("NEXT_PUBLIC_SENTRY_DSN ne mène pas à la région européenne de Sentry (adresse en « .de.sentry.io »).");
  }
  if (voulu === "production" && env.ENCAVE_DEMO === "oui") {
    erreurs.push("ENCAVE_DEMO est à « oui » en production : retire-la. La démo privée se règle avec ENCAVE_DEMO_SLUG et ENCAVE_DEMO_EMAIL.");
  }
  if (voulu === "dev" && surVercel) {
    for (const cle of ["EMAILS_MODE", "PAIEMENTS_MODE", "WHATSAPP_MODE"]) {
      if (env[cle]?.trim() === "reel") erreurs.push(`${cle} est à « reel » en dev : rien ne doit partir pour de vrai.`);
    }
    if (/^[sr]k_live_/.test(env.STRIPE_SECRET_KEY?.trim() ?? "")) erreurs.push("STRIPE_SECRET_KEY est une clé réelle en dev : mets la clé de test.");
    if (URL.parse(adresseApp(env))?.host.replace(/^www\./, "") === env.VERCEL_PROJECT_PRODUCTION_URL) {
      erreurs.push("Les liens du dev mèneraient au site de production : mets l'adresse du dev dans ENCAVE_ADRESSE.");
    }
  }
  return erreurs;
}
