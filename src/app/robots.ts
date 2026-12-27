import type { MetadataRoute } from "next";
import { environnement } from "@/lib/environnement";
import { urlDuSite } from "@/lib/url-site";

/** Tout est ouvert aux moteurs de recherche, sauf la cave, l'API, les liens visiteur (et les pages merci et paiement du module), la connexion, l'inscription et les flux d'agenda (E2.6). Le dev, lui, est fermé en entier. */
export default function robots(): MetadataRoute.Robots {
  if (environnement() === "dev") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cave/", "/api/", "/v/", "/r/*/merci/", "/r/*/payer/", "/connexion", "/inscription", "/valider", "/premiers-pas/", "/flux/"] }],
    sitemap: new URL("/sitemap.xml", urlDuSite()).href,
  };
}
