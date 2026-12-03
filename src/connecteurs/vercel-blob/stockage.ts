/**
 * Vercel Blob, store « encave-photos » à Francfort, accès public (les photos des offres
 * sont faites pour être vues par les visiteurs). Le jeton `BLOB_READ_WRITE_TOKEN`
 * est posé par Vercel quand le store est relié au projet.
 */
import { del, put } from "@vercel/blob";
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
