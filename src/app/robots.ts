import type { MetadataRoute } from "next";
import { urlDuSite } from "@/lib/url-site";

/** Tout est ouvert aux moteurs de recherche, sauf la cave, l'API, les liens visiteur et la connexion. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/cave/", "/api/", "/v/", "/connexion"] }],
    sitemap: new URL("/sitemap.xml", urlDuSite()).href,
  };
}
