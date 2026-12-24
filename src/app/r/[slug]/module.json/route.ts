/**
 * E5.1 et E5.5 — Ce que le code à coller (`public/module.js`) lit pour dessiner le bouton « Réserver »
 * aux couleurs de la cave, dans la langue du site. Seulement des informations publiques de la cave.
 */
import { trouverCavePublique } from "@/db/offres";
import { ENCRES, langueDuModule, texteSurCouleur } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";

const CORS = { "Access-Control-Allow-Origin": "*" };

export async function GET(requete: Request, { params }: RouteContext<"/r/[slug]/module.json">) {
  const { slug } = await params;
  const cave = await trouverCavePublique(slug);
  if (!cave) return Response.json({ erreur: "introuvable" }, { status: 404, headers: CORS });
  const url = new URL(requete.url);
  const langue = langueDuModule(url.searchParams.get("lang"), requete.headers.get("accept-language"), cave.langues);
  const T = TEXTES_MODULE[langue];
  return Response.json(
    { langue, reserver: T.reserver, fermer: T.fermer, couleur: cave.couleur, encre: texteSurCouleur(cave.couleur, ENCRES.claire, ENCRES.foncee), nom: cave.nom },
    // Cinq minutes dans le navigateur du visiteur, jamais dans un cache partagé entre caves (D-049).
    { headers: { ...CORS, "Cache-Control": "private, max-age=300", Vary: "Accept-Language" } },
  );
}
