"use client";
/** D-114 — Les photos de la cave : réduites par le navigateur avant l'envoi, comme celles des offres (E1.6). */
import { useRef, useState, useTransition } from "react";
import { ImagePlus } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { REGLES_PHOTOS } from "@/domaine/offres/photos";
import { REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";
import { reduire } from "../../offres/reduire-photo";
import { ajouterPhotoPage, photoPageEnPremier, retirerPhotoPage } from "./actions";

export function PhotosCave({ slug, photos }: { slug: string; photos: string[] }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const entree = useRef<HTMLInputElement>(null);
  function envoyer(fichiers: FileList | null) {
    const liste = [...(fichiers ?? [])].slice(0, REGLES_PAGE_CAVE.photosMax - photos.length);
    if (!liste.length) return;
    setErreur(null);
    demarrer(async () => {
      for (const f of liste) {
        const fd = new FormData();
        fd.append("photo", await reduire(f), f.name);
        const r = await ajouterPhotoPage(slug, fd);
        if (r.erreur) {
          setErreur(r.erreur);
          break;
        }
      }
      if (entree.current) entree.current.value = "";
    });
  }
  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      {photos.length > 0 && (
        <ul className="page-cave-photos">
          {photos.map((url, i) => (
            <li key={url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt={`Photo ${i + 1}`} width={160} height={120} loading="lazy" />
              <span className="acts-ligne">
                {i > 0 && (
                  <button type="button" className="ec-btn ec-btn--sm" disabled={enCours} onClick={() => demarrer(() => photoPageEnPremier(slug, i))}>
                    En premier
                  </button>
                )}
                <button type="button" className="ec-btn ec-btn--sm" disabled={enCours} onClick={() => demarrer(() => retirerPhotoPage(slug, i))}>
                  Retirer
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {photos.length < REGLES_PAGE_CAVE.photosMax && (
        <label className="ec-btn">
          {enCours ? <Loader taille="sm" /> : <Icone icone={ImagePlus} />}
          {enCours ? "Envoi…" : "Ajouter des photos"}
          <input ref={entree} type="file" accept={REGLES_PHOTOS.types.join(",")} multiple hidden onChange={(e) => envoyer(e.target.files)} />
        </label>
      )}
      <span className="ec-help">
        Le caveau, les vignes, la vue. {REGLES_PAGE_CAVE.photosMax} au plus ; la première sert aussi d&apos;aperçu quand on partage le lien. Pas de visage sans accord.
      </span>
      {erreur && (
        <span className="ec-help" role="alert">
          {erreur}
        </span>
      )}
    </div>
  );
}
