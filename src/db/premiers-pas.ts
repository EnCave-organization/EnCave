/**
 * Les quatre premiers pas et le premier jour de la cave (D-099). Tout passe par `avecCave()` :
 * une cave ne lit et n'écrit que ses propres lignes.
 */
import { and, eq, isNull, notInArray, sql } from "drizzle-orm";
import { avecCave, type Base, type Transaction } from "./client";
import { publierLanguesPretes } from "./offres";
import { caves, journal, membres, reservations } from "./schema";
import { STATUTS_ANNULES } from "@/domaine/reservations/regles";
import { PAS_OUVRABLES, type PasOuvrable } from "@/domaine/inscription/choix";
import type { ValeursPas1 } from "@/domaine/inscription/premiers-pas";

async function noter(tx: Transaction, caveId: string, action: string, details: object = {}) {
  await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action, details });
}

/** Pas 1 : langues, jours d'ouverture, adresse du caveau (vide : on garde l'adresse actuelle, la commune au départ), téléphone (absent : inchangé). */
export function enregistrerPas1(caveId: string, v: ValeursPas1, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      // D-126 : les offres avant la cave, le même ordre de verrous qu'une réservation.
      await publierLanguesPretes(tx, caveId, v.langues);
      await tx
        .update(caves)
        .set({ langues: v.langues, joursOuverture: v.jours, ...(v.adresse ? { adresse: v.adresse } : {}), telephone: v.telephone })
        .where(eq(caves.id, caveId));
      await noter(tx, caveId, "premier_pas_cave", { langues: v.langues, jours: v.jours });
    },
    b,
  );
}

/**
 * Pas 4 et Aujourd'hui : le premier « Copier le lien » pose `lien_copie_le` (la mesure du premier résultat,
 * hypothèse « une cave publie sa première offre et copie son lien en moins de 5 minutes »). Les suivants ne changent rien.
 * Rend `true` seulement pour le premier.
 */
export function noterLienCopie(caveId: string, maintenant = new Date(), b?: Base): Promise<boolean> {
  return avecCave(
    caveId,
    async (tx) => {
      const poses = await tx
        .update(caves)
        .set({ lienCopieLe: maintenant })
        .where(and(eq(caves.id, caveId), isNull(caves.lienCopieLe)))
        .returning({ id: caves.id });
      if (poses.length) await noter(tx, caveId, "lien_copie");
      return poses.length > 0;
    },
    b,
  );
}

/** Une entrée de « Pour aller plus loin » ouverte (module, messages) : la clé est gardée une fois. */
export function marquerPasOuvert(caveId: string, cle: PasOuvrable, b?: Base): Promise<void> {
  if (!(PAS_OUVRABLES as readonly string[]).includes(cle)) return Promise.reject(new Error("Étape inconnue."));
  return avecCave(
    caveId,
    async (tx) => {
      await tx
        .update(caves)
        .set({ pasOuverts: sql`array_append(${caves.pasOuverts}, ${cle})` })
        .where(and(eq(caves.id, caveId), sql`not (${cle} = any(${caves.pasOuverts}))`));
    },
    b,
  );
}

/** « Masquer » : la liste « Pour aller plus loin » ne revient plus (la première date reste). */
export function masquerListe(caveId: string, maintenant = new Date(), b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      await tx
        .update(caves)
        .set({ listeMasqueeLe: maintenant })
        .where(and(eq(caves.id, caveId), isNull(caves.listeMasqueeLe)));
    },
    b,
  );
}

/** Ce que la carte et la liste du premier jour lisent en plus de la page du jour : réservations prises, membres. */
export function lireOuverture(caveId: string, b?: Base): Promise<{ reservations: number; membres: number }> {
  return avecCave(
    caveId,
    async (tx) => {
      const [{ n: r }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(reservations)
        .where(notInArray(reservations.statut, [...STATUTS_ANNULES]));
      const [{ n: m }] = await tx.select({ n: sql<number>`count(*)::int` }).from(membres);
      return { reservations: r, membres: m };
    },
    b,
  );
}
