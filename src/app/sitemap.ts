import type { MetadataRoute } from "next";
import { environnement } from "@/lib/environnement";
import { urlDuSite } from "@/lib/url-site";

/** Les pages publiques à indexer : l'accueil et le film de la démo. Rien en dev. */
export default function sitemap(): MetadataRoute.Sitemap {
  if (environnement() === "dev") return [];
  return ["/", "/demo"].map((chemin) => ({ url: new URL(chemin, urlDuSite()).href }));
}
