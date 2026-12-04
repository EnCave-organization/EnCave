import type { MetadataRoute } from "next";
import { urlDuSite } from "@/lib/url-site";

/** Une seule page publique à indexer : l'accueil. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: new URL("/", urlDuSite()).href }];
}
