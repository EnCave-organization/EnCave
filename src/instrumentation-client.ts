import { signaler } from "@/lib/erreurs/navigateur";

// Une erreur qu'aucun écran n'a rattrapée. Celles d'une extension du navigateur ne passent pas par nos fichiers : on les laisse.
const deNous = (e: unknown) => e instanceof Error && !!e.stack?.includes("/_next/");

if (process.env.NEXT_PUBLIC_SENTRY_DSN?.trim()) {
  window.addEventListener("error", (e) => void (deNous(e.error) && signaler(e.error)));
  window.addEventListener("unhandledrejection", (e) => void (deNous(e.reason) && signaler(e.reason)));
}
