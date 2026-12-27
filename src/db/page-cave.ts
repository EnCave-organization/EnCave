/**
 * D-116 — La page de la cave : langues de l'accueil, histoire, cépages, accès, liens et photos.
 * Écrits par la cave dans Réglages, Page de la cave ; lus par `/r/<slug>`, son JSON-LD et son `llms.txt`.
 */
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { publierLanguesPretes } from "./offres";
import { caves, journal } from "./schema";
import { LANGUES, LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { PhotoRefusee, verifierPhoto, type Stockage } from "@/domaine/offres/photos";
import { TraductionImpossible, type Traducteur } from "@/domaine/offres/traduction";
import { empreintePresentation, ReglagePerime, type SaisiePresentation } from "@/domaine/caves/empreinte";
import { PresentationRefusee, REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";

const COLONNES = {
  langues: caves.langues, histoire: caves.histoire, cepages: caves.cepages, gare: caves.gare, gareMinutes: caves.gareMinutes,
  parkingPlaces: caves.parkingPlaces, accueilCars: caves.accueilCars, liens: caves.liens, siteWeb: caves.siteWeb, joursOuverture: caves.joursOuverture,
};

/** `version` : l'empreinte affichée par le formulaire, refusée si la page a changé depuis. Rend la nouvelle. */
export async function enregistrerPresentation(caveId: string, s: SaisiePresentation, b?: Base, version?: string): Promise<string> {
  if (s.gare.length > REGLES_PAGE_CAVE.gareMax) throw new PresentationRefusee(`Le nom de la gare tient en ${REGLES_PAGE_CAVE.gareMax} caractères.`);
  if (!s.langues.includes(LANGUE_DE_SAISIE)) throw new PresentationRefusee("Le français reste toujours : c'est la langue de tes textes.");
  const histoire = Object.fromEntries(LANGUES.flatMap((l) => (s.histoire[l]?.trim() ? [[l, s.histoire[l]!.trim()]] : [])));
  return avecCave(
    caveId,
    async (tx) => {
      // D-126 : les offres avant la cave, le même ordre de verrous qu'une réservation.
      await publierLanguesPretes(tx, caveId, s.langues);
      // NO KEY UPDATE : une écriture liée à la cave (KEY SHARE de la clé étrangère) ne nous bloque pas, donc pas d'attente croisée.
      const [avant] = await tx.select(COLONNES).from(caves).where(eq(caves.id, caveId)).for("no key update");
      if (version !== undefined && version !== empreintePresentation(avant)) throw new ReglagePerime();
      const [apres] = await tx
        .update(caves)
        .set({ langues: [...s.langues], histoire, cepages: s.cepages, gare: s.gare.trim(), gareMinutes: s.gare.trim() ? s.gareMinutes : null, parkingPlaces: s.parkingPlaces, accueilCars: s.accueilCars, liens: s.liens, siteWeb: s.siteWeb, joursOuverture: s.joursOuverture })
        .where(eq(caves.id, caveId))
        .returning(COLONNES);
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "page_cave", details: { langues: s.langues, jours: s.joursOuverture, histoire: Object.keys(histoire) } });
      return empreintePresentation(apres);
    },
    b,
  );
}

/**
 * L'IA propose l'histoire dans une autre langue, à partir du français (même traducteur que les offres, E1.7).
 * Rien n'est écrit : la proposition revient dans le formulaire, la cave la relit et enregistre.
 */
export async function proposerHistoire(nomCave: string, francais: string, vers: Langue, traduire: Traducteur): Promise<string> {
  if (vers === LANGUE_DE_SAISIE) throw new TraductionImpossible("Le français est la langue de saisie.");
  if (!francais.trim()) throw new TraductionImpossible("Écris d'abord l'histoire en français : l'IA traduit à partir d'elle.");
  // Le titre porte le nom de la cave, que l'IA garde tel quel (consigne : pas de traduction des noms).
  const r = await traduire({ titre: nomCave, description: francais.trim(), lieu: "", options: [] }, vers);
  return r.description;
}

/** Ajouter une photo de la cave : déposée hors transaction, retirée si la base refuse ensuite. */
export async function ajouterPhotoCave(caveId: string, fichier: Blob, stockage: Stockage, b?: Base): Promise<void> {
  const avant = await avecCave(caveId, async (tx) => (await tx.select({ photos: caves.photos }).from(caves).where(eq(caves.id, caveId)))[0]?.photos ?? [], b);
  const refus = verifierPhoto({ type: fichier.type, taille: fichier.size }, avant.length);
  if (refus) throw new PhotoRefusee(refus.replace("Une offre a", "La page de la cave a"));
  const url = await stockage.deposer(`caves/${caveId}/page/photo`, fichier, fichier.type);
  try {
    await avecCave(
      caveId,
      async (tx) => {
        // Verrou sur la cave : deux ajouts en même temps ne dépassent pas le maximum.
        const [c] = await tx.select({ photos: caves.photos }).from(caves).where(eq(caves.id, caveId)).for("update");
        if ((c?.photos.length ?? 0) >= REGLES_PAGE_CAVE.photosMax) throw new PhotoRefusee(`La page de la cave a au plus ${REGLES_PAGE_CAVE.photosMax} photos. Retire une photo pour en ajouter une.`);
        await tx.update(caves).set({ photos: [...(c?.photos ?? []), url] }).where(eq(caves.id, caveId));
        await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "page_photo_ajoutee" });
      },
      b,
    );
  } catch (e) {
    await stockage.supprimer(url).catch(() => undefined);
    throw e;
  }
}

/** Retirer une photo (par sa position) ; le fichier est supprimé du stockage. */
export async function retirerPhotoCave(caveId: string, position: number, stockage: Stockage, b?: Base): Promise<void> {
  const url = await avecCave(
    caveId,
    async (tx) => {
      const [c] = await tx.select({ photos: caves.photos }).from(caves).where(eq(caves.id, caveId)).for("update");
      const photos = c?.photos ?? [];
      if (!Number.isInteger(position) || position < 0 || position >= photos.length) return null;
      await tx.update(caves).set({ photos: photos.filter((_, i) => i !== position) }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "page_photo_retiree" });
      return photos[position];
    },
    b,
  );
  if (url) await stockage.supprimer(url).catch(() => undefined);
}

/** Mettre une photo en premier (celle des aperçus de partage et des moteurs). */
export function photoEnPremier(caveId: string, position: number, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const [c] = await tx.select({ photos: caves.photos }).from(caves).where(eq(caves.id, caveId)).for("update");
      const photos = c?.photos ?? [];
      if (!Number.isInteger(position) || position <= 0 || position >= photos.length) return;
      await tx.update(caves).set({ photos: [photos[position], ...photos.filter((_, i) => i !== position)] }).where(eq(caves.id, caveId));
    },
    b,
  );
}
