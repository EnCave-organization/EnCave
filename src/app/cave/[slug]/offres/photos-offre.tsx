"use client";
/**
 * E1.6 — Les photos d'une offre, dans la fiche. Chaque photo part tout de suite,
 * réduite par le navigateur (le téléphone envoie sinon des fichiers de plusieurs Mo).
 */
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { Camera, Star, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { REGLES_PHOTOS, type PhotoOffre } from "@/domaine/offres/photos";
import { ajouterPhotoOffre, choisirPrincipale, retirerPhotoOffre } from "./actions";

/** Réduit la photo à `coteMaxPx` en JPEG. Si le navigateur ne sait pas la lire, on envoie l'original. */
async function reduire(fichier: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(fichier);
    const echelle = Math.min(1, REGLES_PHOTOS.coteMaxPx / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * echelle);
    canvas.height = Math.round(image.height * echelle);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const reduite = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", REGLES_PHOTOS.qualiteJpeg));
    return reduite ?? fichier;
  } catch {
    return fichier;
  }
}

export function PhotosOffre({ slug, offreId, photos }: { slug: string; offreId: string; photos: PhotoOffre[] }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const entree = useRef<HTMLInputElement>(null);
  const complet = photos.length >= REGLES_PHOTOS.maxParOffre;

  function envoyer(fichiers: FileList | null) {
    const fichier = fichiers?.[0];
    if (!fichier) return;
    setErreur(null);
    demarrer(async () => {
      const fd = new FormData();
      fd.append("photo", await reduire(fichier), fichier.name);
      const r = await ajouterPhotoOffre(slug, offreId, fd);
      if (r.erreur) setErreur(r.erreur);
      if (entree.current) entree.current.value = "";
    });
  }

  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <span className="ec-label" id="photos-titre">
        Photos
      </span>
      <ul className="photos" aria-labelledby="photos-titre">
        {photos.map((p, i) => (
          <li key={p.id} className="photo">
            <Image src={p.url} alt={i === 0 ? "Photo principale" : `Photo ${i + 1}`} width={132} height={99} unoptimized />
            <span className="photo-acts">
              {i === 0 ? (
                <span className="quiet">Photo principale</span>
              ) : (
                <button
                  type="button"
                  className="ec-btn ec-btn--sm ec-btn--quiet"
                  disabled={enCours}
                  onClick={() => demarrer(() => choisirPrincipale(slug, offreId, p.id))}
                >
                  <Icone icone={Star} />
                  Principale
                </button>
              )}
              <button
                type="button"
                className="ec-btn ec-btn--icon"
                aria-label={`Retirer la photo ${i + 1}`}
                disabled={enCours}
                onClick={() => demarrer(() => retirerPhotoOffre(slug, offreId, p.id))}
              >
                <Icone icone={Trash2} />
              </button>
            </span>
          </li>
        ))}
        {!complet && (
          <li>
            <label className="photo photo--add">
              {enCours ? (
                <Loader taille="sm" />
              ) : (
                <>
                  <Icone icone={Camera} />
                  Ajouter une photo
                </>
              )}
              <input
                ref={entree}
                className="sr-only"
                type="file"
                accept={REGLES_PHOTOS.types.join(",")}
                disabled={enCours}
                onChange={(ev) => envoyer(ev.currentTarget.files)}
              />
            </label>
          </li>
        )}
      </ul>
      {erreur ? (
        <span className="ec-help" role="alert">
          {erreur}
        </span>
      ) : (
        !photos.length && <span className="ec-help">Une offre avec photo est réservée plus souvent. Une seule suffit pour commencer.</span>
      )}
    </div>
  );
}
