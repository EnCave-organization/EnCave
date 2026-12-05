/**
 * Les modèles d'offre du deuxième pas (D-099) : trois lignes de la table `modeles_offre`,
 * en lecture seule pour l'application. Pour en changer un : une migration, pas du code.
 */
import { asc, eq } from "drizzle-orm";
import { sansCave, type Base } from "./client";
import { modelesOffre } from "./schema";

export type ModeleOffre = typeof modelesOffre.$inferSelect;

/** Les modèles en service, dans l'ordre. */
export function listerModeles(b?: Base): Promise<ModeleOffre[]> {
  return sansCave((tx) => tx.select().from(modelesOffre).where(eq(modelesOffre.actif, true)).orderBy(asc(modelesOffre.position)), b);
}
