"use client";
/** E5.5 — Le logo de la cave : réduit par le navigateur avant l'envoi, comme les photos (E1.6). */
import { useRef, useState, useTransition } from "react";
import { ImageUp } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { REGLES_PHOTOS } from "@/domaine/offres/photos";
import { changerLogoCave } from "./actions";
import { reduire } from "../../offres/reduire-photo";

/** Le logo s'affiche à 40 px : 400 px suffisent largement, même sur un écran très fin. */
const COTE_LOGO_PX = 400;

/** Même réduction que les photos (décodée directement en petit : pas d'écran blanc sur iPhone, audit n° 11). PNG garde la transparence. */
async function reduireLogo(fichier: File): Promise<Blob> {
  const reduite = await reduire(fichier, { cote: COTE_LOGO_PX, type: "image/png" });
  return reduite.size <= REGLES_PHOTOS.poidsMaxOctets ? reduite : fichier;
}

export function Logo({ slug, url }: { slug: string; url: string | null }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const entree = useRef<HTMLInputElement>(null);
  function envoyer(fichiers: FileList | null) {
    const f = fichiers?.[0];
    if (!f) return;
    setErreur(null);
    demarrer(async () => {
      const fd = new FormData();
      fd.append("logo", await reduireLogo(f), f.name);
      const r = await changerLogoCave(slug, fd);
      if (r.erreur) setErreur(r.erreur);
      if (entree.current) entree.current.value = "";
    });
  }
  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <span className="ec-label">Logo</span>
      <div className="couleur-ligne">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url && <img className="logo-apercu" src={url} alt="Logo actuel" width={56} height={56} />}
        <label className="ec-btn">
          {enCours ? <Loader taille="sm" /> : <Icone icone={ImageUp} />}
          {url ? "Changer le logo" : "Ajouter un logo"}
          <input ref={entree} type="file" accept={REGLES_PHOTOS.types.join(",")} hidden onChange={(e) => envoyer(e.target.files)} />
        </label>
        {url && (
          <button type="button" className="ec-btn" onClick={() => demarrer(async () => void (await changerLogoCave(slug, null)))}>
            Retirer
          </button>
        )}
      </div>
      <span className="ec-help">Affiché en haut de la page de réservation. Sans logo : l&apos;initiale de la cave, sur sa couleur.</span>
      {erreur && <span className="ec-help" role="alert">{erreur}</span>}
    </div>
  );
}
