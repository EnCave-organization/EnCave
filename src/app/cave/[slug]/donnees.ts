import { notFound } from "next/navigation";
import { trouverCave, type Cave } from "@/db/offres";

/**
 * La cave de l'adresse `/cave/<slug>`. Introuvable : page 404.
 * Tant que la connexion des utilisateurs n'existe pas (Better Auth, fil à part),
 * l'adresse suffit pour ouvrir le back-office d'une cave de démonstration.
 */
export async function caveOu404(slug: string): Promise<Cave> {
  const cave = await trouverCave(slug);
  if (!cave) notFound();
  return cave;
}

/** Les initiales de la cave, pour sa pastille : « Cave des Trois Murets » → « TM ». */
export function initiales(nom: string): string {
  const mots = nom.split(/\s+/).filter((m) => m.length > 2 && m[0] === m[0].toUpperCase() && !/^(Cave|Caves|Maison|Domaine)$/i.test(m));
  const choisis = (mots.length ? mots : nom.split(/\s+/)).slice(0, 2);
  return choisis.map((m) => m[0].toUpperCase()).join("");
}
