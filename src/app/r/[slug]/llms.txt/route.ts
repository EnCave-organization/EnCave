/**
 * Pari 1 de la vision IA (H-33) — La page de réservation de la cave, en texte pour les assistants IA (`llms.txt`).
 * Les mêmes offres, prix et jours libres que la page `/r/<slug>`, lus en direct. Rien de privé.
 */
import { trouverCavePublique } from "@/db/offres";
import { lireModule } from "@/db/en-ligne";
import { langueDuModule } from "@/domaine/module/regles";
import { llmsTxtCave } from "@/domaine/visibilite-ia/regles";
import { urlDuSite } from "@/lib/url-site";

export async function GET(requete: Request, { params }: RouteContext<"/r/[slug]/llms.txt">) {
  const { slug } = await params;
  const cave = await trouverCavePublique(slug);
  if (!cave) return new Response("Introuvable.\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const langue = langueDuModule(new URL(requete.url).searchParams.get("lang"), requete.headers.get("accept-language"), cave.langues);
  const maintenant = new Date();
  const m = await lireModule(cave, langue, maintenant);
  return new Response(llmsTxtCave(cave, m.offres, langue, urlDuSite(), maintenant), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Cinq minutes au plus : les jours libres changent. Jamais dans un cache partagé entre caves (D-049).
      "Cache-Control": "private, max-age=300",
      Vary: "Accept-Language",
      // La cave fictive de démonstration ne sort jamais dans les moteurs (D-116).
      ...(cave.demonstration ? { "X-Robots-Tag": "noindex" } : {}),
    },
  });
}
