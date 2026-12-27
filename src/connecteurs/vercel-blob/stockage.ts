/**
 * Vercel Blob, store « encave-photos » à Francfort, accès public (les photos des offres
 * sont faites pour être vues par les visiteurs). Le jeton `BLOB_READ_WRITE_TOKEN`
 * est posé par Vercel quand le store est relié au projet.
 */
import { del, list, put } from "@vercel/blob";
import { PhotoRefusee, type Stockage } from "@/domaine/offres/photos";

export const stockageVercelBlob: Stockage = {
  async deposer(chemin, donnees, type) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) throw new PhotoRefusee("Le stockage des photos n'est pas configuré.");
    const r = await put(chemin, donnees, { access: "public", contentType: type, addRandomSuffix: true });
    return r.url;
  },
  async supprimer(url) {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return;
    await del(url);
  },
};

/** Supprime tout ce qui est rangé sous `prefixe` (« caves/<id>/ »). Listé en entier d'abord : supprimer ne décale pas les pages. */
export async function supprimerDossier(prefixe: string): Promise<void> {
  const pages: string[][] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: prefixe, cursor });
    pages.push(page.blobs.map((x) => x.url));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  for (const urls of pages) if (urls.length) await del(urls);
}
