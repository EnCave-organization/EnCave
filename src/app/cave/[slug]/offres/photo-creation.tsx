"use client";
/**
 * 3.6 — Une photo choisie pendant la création de l'offre. Elle est réduite par le navigateur (comme sur la fiche),
 * gardée ici, puis envoyée avec le formulaire : le serveur l'ajoute juste après avoir créé l'offre.
 * Une seule photo à la création (le formulaire tient dans les 2 Mo d'une action) ; les autres s'ajoutent sur la fiche.
 */
import { useState, useTransition } from "react";
import NextImage from "next/image";
import { Camera, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { verifierPhoto } from "@/domaine/offres/photos";
import { reduire } from "./reduire-photo";

export type PhotoChoisie = { blob: Blob; nom: string; url: string };

export function PhotoCreation({ initiale, surChoix }: { initiale?: string; surChoix: (photo: PhotoChoisie | null) => void }) {
  const [apercu, setApercu] = useState<string | null>(initiale ?? null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function choisir(fichier: File | undefined) {
    if (!fichier) return;
    setErreur(null);
    demarrer(async () => {
      const reduite = await reduire(fichier);
      const refus = verifierPhoto({ type: reduite.type, taille: reduite.size }, 0);
      if (refus) return setErreur(refus);
      const url = await new Promise<string>((resolve, reject) => {
        const lecteur = new FileReader();
        lecteur.onload = () => resolve(String(lecteur.result));
        lecteur.onerror = () => reject(lecteur.error);
        lecteur.readAsDataURL(reduite);
      }).catch(() => null);
      if (!url) return setErreur("Impossible de lire cette photo. Choisis-en une autre.");
      setApercu(url);
      surChoix({ blob: reduite, nom: fichier.name, url });
    });
  }

  function retirer() {
    setApercu(null);
    setErreur(null);
    surChoix(null);
  }

  return (
    <div className={`ec-field${erreur ? " is-error" : ""}`}>
      <span className="ec-label">Photo (facultatif)</span>
      {apercu ? (
        <div className="photo">
          <NextImage src={apercu} alt="Photo choisie" width={132} height={99} unoptimized />
          <span className="photo-acts">
            <span className="quiet">Photo principale</span>
            <button type="button" className="ec-btn ec-btn--icon" aria-label="Retirer la photo" onClick={retirer}>
              <Icone icone={Trash2} />
            </button>
          </span>
        </div>
      ) : (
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
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Choisir une photo"
            disabled={enCours}
            onChange={(ev) => {
              choisir(ev.currentTarget.files?.[0]);
              ev.currentTarget.value = "";
            }}
          />
        </label>
      )}
      {erreur ? (
        <span className="ec-help" role="alert">
          {erreur}
        </span>
      ) : (
        <span className="ec-help">Une offre avec photo est réservée plus souvent. Les autres photos s&apos;ajoutent ensuite, sur la fiche de l&apos;offre.</span>
      )}
    </div>
  );
}
