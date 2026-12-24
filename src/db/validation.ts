import { and, eq } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { trouverCave } from "./offres";
import { caves, journal } from "./schema";

/** La première décision est définitive. Un refus rend la fiche dans la même transaction. */
export async function deciderInscription(slug: string, validation: "validee" | "refusee", b: Base) {
  const cave = await trouverCave(slug, b);
  if (!cave) return false;
  return avecCave(cave.id, async (tx) => {
    const [modifiee] = await tx.update(caves)
      .set({ validation, ...(validation === "refusee" ? { registreSlug: null } : {}) })
      .where(and(eq(caves.id, cave.id), eq(caves.validation, "en_attente"), eq(caves.origine, "inscription"), eq(caves.demonstration, false)))
      .returning({ id: caves.id });
    if (!modifiee) return false;
    await tx.insert(journal).values({ caveId: cave.id, objet: "cave", objetId: cave.id, action: validation, details: { registre: cave.registreSlug } });
    return true;
  }, b);
}

export function inscriptionsEnAttente(b: Base) {
  return sansCave(tx => tx.select({ slug: caves.slug, nom: caves.nom, registre: caves.registreSlug, depuis: caves.creeeLe })
    .from(caves).where(eq(caves.validation, "en_attente")).orderBy(caves.creeeLe), b);
}
