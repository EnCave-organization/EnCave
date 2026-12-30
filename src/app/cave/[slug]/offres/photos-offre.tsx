"use client";
/**
 * E1.6 — Les photos d'une offre, dans la fiche. Chaque photo part tout de suite,
 * réduite par le navigateur (le téléphone envoie sinon des fichiers de plusieurs Mo).
 */
import NextImage from "next/image";
import { useRef, useState, useTransition } from "react";
import { Camera, Star, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { REGLES_PHOTOS, type PhotoOffre } from "@/domaine/offres/photos";
import { reduire } from "./reduire-photo";
import { ajouterPhotoOffre, choisirPrincipale, retirerPhotoOffre, type EtatPhotos } from "./actions";
import { OffreARecharger } from "./offre-a-recharger";

/** `version` : l'offre telle que la fiche la montre ; un geste sur une fiche dépassée est refusé. */
export function PhotosOffre({ slug, offreId, version, photos }: { slug: string; offreId: string; version: string; photos: PhotoOffre[] }) {
  const [perimee, setPerimee] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const entree = useRef<HTMLInputElement>(null);
  const complet = photos.length >= REGLES_PHOTOS.maxParOffre;

  function agir(geste: () => Promise<EtatPhotos>) {
    setErreur(null);
    demarrer(async () => {
      const r = await geste();
      if (r.erreur) setErreur(r.erreur);
      // Un numéro par refus : le bandeau revient sous les yeux à chaque essai.
      if (r.perimee) setPerimee((n) => n + 1);
    });
  }

  function envoyer(fichiers: FileList | null) {
    const fichier = fichiers?.[0];
    if (!fichier) return;
    agir(async () => {
      const fd = new FormData();
      fd.append("photo", await reduire(fichier), fichier.name);
      const r = await ajouterPhotoOffre(slug, offreId, version, fd);
      if (entree.current) entree.current.value = "";
      return r;
    });
  }

  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <span className="ec-label" id="photos-titre">
        Photos
      </span>
      {perimee > 0 && <OffreARecharger key={perimee} adresse={`/cave/${slug}/offres/${offreId}`} />}
      <ul className="photos" aria-labelledby="photos-titre">
        {photos.map((p, i) => (
          <li key={p.id} className="photo">
            <NextImage src={p.url} alt={i === 0 ? "Photo principale" : `Photo ${i + 1}`} width={132} height={99} unoptimized />
            <span className="photo-acts">
              {i === 0 ? (
                <span className="quiet">Photo principale</span>
              ) : (
                <button
                  type="button"
                  className="ec-btn ec-btn--sm ec-btn--quiet"
                  disabled={enCours}
                  onClick={() => agir(() => choisirPrincipale(slug, offreId, version, p.id))}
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
                onClick={() => agir(() => retirerPhotoOffre(slug, offreId, version, p.id))}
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
