import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSION } from "@/domaine/connexion/choix";

/**
 * D-075 — Sans session, toute page du back-office mène à la connexion, avec la page demandée en entier
 * (`suite`) : après le code, on revient exactement là (campagne connexion, 3.12.2026).
 * Ici, seulement la présence du cookie : la vraie vérification reste dans `exigerAcces`.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has(COOKIE_SESSION)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  const url = new URL("/connexion", request.url);
  url.searchParams.set("suite", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = { matcher: "/cave/:path*" };
