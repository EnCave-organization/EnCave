"use client";
import { REGLES_PHOTOS } from "@/domaine/offres/photos";

/**
 * Réduit la photo à `cote` (par défaut `coteMaxPx`, en JPEG ; le logo : 400 px en PNG). Si le navigateur ne sait pas la lire, on envoie l'original.
 * Retour de Sam (4.12.2026, iPhone) : écran blanc après une photo. Une photo de 48 Mpx décodée en entier
 * pèse près de 200 Mo en mémoire, assez pour que Safari ferme la page. Le navigateur la décode donc
 * directement à la taille réduite quand il le sait (`resizeWidth`), et tout est libéré aussitôt.
 */
export async function reduire(fichier: File, { cote = REGLES_PHOTOS.coteMaxPx, type = "image/jpeg" }: { cote?: number; type?: "image/jpeg" | "image/png" } = {}): Promise<Blob> {
  let image: ImageBitmap | null = null;
  const canvas = document.createElement("canvas");
  try {
    const taille = await new Promise<{ l: number; h: number }>((ok, ko) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        ok({ l: img.naturalWidth, h: img.naturalHeight });
        URL.revokeObjectURL(url);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        ko(new Error("illisible"));
      };
      img.src = url;
    });
    const echelle = Math.min(1, cote / Math.max(taille.l, taille.h));
    const l = Math.max(1, Math.round(taille.l * echelle));
    const h = Math.max(1, Math.round(taille.h * echelle));
    image = await createImageBitmap(fichier, { resizeWidth: l, resizeHeight: h, resizeQuality: "high" });
    canvas.width = l;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(image, 0, 0, l, h);
    const reduite = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, REGLES_PHOTOS.qualiteJpeg));
    return reduite ?? fichier;
  } catch {
    return fichier;
  } finally {
    image?.close();
    canvas.width = canvas.height = 0;
  }
}

