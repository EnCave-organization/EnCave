import type { MetadataRoute } from "next";
import { urlDuSite } from "@/lib/url-site";

/** Les pages publiques à indexer : l'accueil et le film de la démo. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/demo"].map((chemin) => ({ url: new URL(chemin, urlDuSite()).href }));
}
