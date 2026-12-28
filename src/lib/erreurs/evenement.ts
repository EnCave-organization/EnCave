/**
 * Ce qui part chez Sentry quand un écran ou une action plante, et rien d'autre.
 * L'événement est reconstruit champ par champ : un champ que Sentry ajouterait demain ne part pas tout seul.
 * Jamais : nom, e-mail, téléphone, message, contenu d'un formulaire, cookie, en-tête, adresse IP, jeton d'un lien.
 */
import type { ErrorEvent, StackFrame } from "@sentry/nextjs";

const CACHE = "[…]";
const LONGUEUR = 300;

/** L'écran sans ce qui désigne quelqu'un : un identifiant ou un jeton devient « […] », les paramètres tombent. */
export function ecranDe(adresse: string): string {
  const chemin = adresse.replace(/^[a-z]+:\/\/[^/]+/i, "").split(/[?#]/)[0];
  return (
    chemin
      .split("/")
      .map((s) => (/^[a-z-]{0,40}(\.[a-z]{2,5})?$/.test(s) ? s : CACHE))
      .join("/") || "/"
  );
}

/** Le message d'une erreur cite souvent la valeur fautive, et celui de la base recopie les valeurs de la requête. */
export function messageSur(message: string): string {
  return message
    .split(/\r?\n/)[0]
    .split(/\bparams:/)[0]
    .replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, CACHE)
    .replace(/[^\s"'<>()«»]+@[^\s"'<>()«»]+/g, CACHE)
    .replace(/"[^"]*("|$)|«[^»]*(»|$)|“[^”]*(”|$)|`[^`]*(`|$)/g, CACHE)
    .replace(/(^|[\s(=:,])(?<!reading )'[^']*('|$)/g, `$1${CACHE}`)
    .replace(/=\s*\([^)]*(\)|$)/g, `=${CACHE}`)
    .replace(/\+?\d[\d\s./-]{3,}\d/g, CACHE)
    .replace(/[\w-]{25,}/g, CACHE)
    .slice(0, LONGUEUR)
    .trim();
}

/** Un fichier de l'application garde son nom : Sentry s'en sert pour retrouver la ligne. Le reste est une page, donc une adresse. */
const fichierSur = (f: string) => (/\/_next\/|\/\.next\/|\/node_modules\/|^node:/.test(f) ? f.split(/[?#]/)[0] : ecranDe(f));

const ligneSure = ({ filename, function: fonction, lineno, colno, in_app }: StackFrame): StackFrame => ({
  filename: filename && fichierSur(filename),
  function: fonction,
  lineno,
  colno,
  in_app,
});

const ETIQUETTES = ["ecran", "origine", "code", "navigateur"];

export function evenementSur(e: ErrorEvent): ErrorEvent {
  return {
    type: undefined,
    event_id: e.event_id,
    timestamp: e.timestamp,
    platform: e.platform,
    level: e.level,
    environment: e.environment,
    release: e.release,
    tags: Object.fromEntries(Object.entries(e.tags ?? {}).filter(([cle]) => ETIQUETTES.includes(cle))),
    exception: {
      values: e.exception?.values?.map((x) => ({
        type: x.type,
        value: x.value && messageSur(x.value),
        stacktrace: x.stacktrace && { frames: x.stacktrace.frames?.map(ligneSure) },
      })),
    },
    debug_meta: e.debug_meta && {
      images: e.debug_meta.images?.filter((i) => i.type === "sourcemap").map((i) => ({ type: "sourcemap", code_file: fichierSur(i.code_file), debug_id: i.debug_id })),
    },
  };
}

/** Le code d'une erreur de la base ou du réseau (« 23505 », « ECONNREFUSED ») : utile, et sans donnée. */
export function codeDe(erreur: unknown): string | undefined {
  for (let e = erreur, i = 0; e && typeof e === "object" && i < 4; e = (e as { cause?: unknown }).cause, i++) {
    const code = (e as { code?: unknown }).code;
    if (typeof code === "string" && /^[A-Z0-9_]{3,40}$/.test(code)) return code;
  }
}

/** Le réseau coupé à la vigne ou une page quittée : rien à corriger, et de quoi noyer les vraies erreurs. */
export function estDuBruit(erreur: unknown): boolean {
  const { name = "", message = "" } = (erreur ?? {}) as { name?: string; message?: string };
  return /AbortError|ResponseAborted|ChunkLoadError/.test(name) || /failed to fetch|load failed|networkerror|network connection was lost|failed to load chunk|dynamically imported module/i.test(message);
}

/** Une même erreur part une fois par dix minutes : une page cassée très visitée ne vide pas le quota du mois. */
const PAUSE = 10 * 60_000;
const vues = new Map<string, number>();
export function dejaSignalee(erreur: unknown, ecran: string, maintenant = Date.now()): boolean {
  const { name = "", message = String(erreur) } = (erreur ?? {}) as { name?: string; message?: string };
  const cle = `${ecran} ${name} ${messageSur(String(message))}`;
  const avant = vues.get(cle);
  if (avant !== undefined && maintenant - avant < PAUSE) return true;
  if (vues.size >= 200) vues.clear();
  vues.set(cle, maintenant);
  return false;
}

/** Les mêmes réglages au serveur et au navigateur. Tout ce que Sentry peut relever de lui-même est coupé, avant même `evenementSur`. */
export const REGLAGES = {
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_ENCAVE_ENV || "local",
  release: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA,
  integrations: [],
  sendClientReports: false,
  beforeSend: evenementSur,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: { request: false, response: false }, httpBodies: [], urlQueryParams: false, databaseQueryData: false, stackFrameVariables: false, frameContextLines: 0 },
};
