import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSION } from "@/domaine/connexion/choix";
import { COOKIE_ORIGINE, origineAssistant } from "@/domaine/visibilite-ia/regles";

/**
 * D-075 — Sans session, toute page du back-office mène à la connexion, avec la page demandée en entier
 * (`suite`) : après le code, on revient exactement là (campagne connexion, 3.12.2026).
 * Ici, seulement la présence du cookie : la vraie vérification reste dans `exigerAcces`.
 *
 * H-34 — Sur la page de réservation d'une cave, un visiteur envoyé par un assistant IA (ChatGPT, Perplexity…)
 * garde le nom de l'assistant dans un cookie d'une journée, relu quand il réserve. Rien d'autre n'est gardé.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/r/")) {
    const reponse = NextResponse.next();
    const assistant = origineAssistant(request.nextUrl.searchParams.get("utm_source"), request.headers.get("referer"));
    if (assistant) reponse.cookies.set(COOKIE_ORIGINE, assistant, { path: pathname, maxAge: 86_400, httpOnly: true, secure: true, sameSite: "lax" });
    return reponse;
  }
  // Une redirection 307 rejouerait le POST sur /connexion. L’action vérifie elle-même la session.
  if (request.method === "POST" && /^\/cave\/[^/]+\/(reservations|agenda)(\/|$)/.test(pathname)) return NextResponse.next();
  if (request.cookies.has(COOKIE_SESSION)) return NextResponse.next();
  const url = new URL("/connexion", request.url);
  url.searchParams.set("suite", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/cave/:path*", "/r/:slug"] };
