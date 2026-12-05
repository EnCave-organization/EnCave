"use client";

import { useEffect, useRef, useState } from "react";
import { FILM } from "./film";

/** Même règle que la feuille de style : le film portrait sert aux téléphones tenus debout. */
const REQUETE_PORTRAIT = "(max-width: 700px) and (orientation: portrait)";
const REQUETE_MOUVEMENT_REDUIT = "(prefers-reduced-motion: reduce)";

/**
 * Le film de la démo, lancé tout seul et sans le son (les navigateurs n'acceptent pas mieux), avec un bouton
 * bien visible pour remettre le son. Mouvement réduit demandé : rien ne démarre seul, la personne lance le film.
 * Une seule vidéo démarre : celle que la feuille de style montre, l'autre ne télécharge rien.
 */
export function LecteurFilm() {
  const refs = useRef<Record<"paysage" | "portrait", HTMLVideoElement | null>>({ paysage: null, portrait: null });
  const [actif, setActif] = useState<"paysage" | "portrait" | null>(null);
  const [muet, setMuet] = useState(true);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const format = window.matchMedia(REQUETE_PORTRAIT).matches ? "portrait" : "paysage";
    setActif(format);
    if (window.matchMedia(REQUETE_MOUVEMENT_REDUIT).matches) return;
    const video = refs.current[format];
    if (!video) return;
    video.muted = true;
    video.preload = "auto";
    // Si le navigateur refuse de lancer tout seul, les commandes de la vidéo restent là.
    video.play?.()?.catch(() => {});
  }, []);

  function basculerSon() {
    const video = actif ? refs.current[actif] : null;
    if (!video) return;
    video.muted = !video.muted;
    setMuet(video.muted);
    if (!video.muted && video.paused) video.play?.()?.catch(() => {});
  }

  return (
    <div className="pdemo-film">
      {(["paysage", "portrait"] as const).map((format) => {
        const f = FILM[format];
        return (
          <video
            key={format}
            ref={(el) => {
              refs.current[format] = el;
            }}
            className={`pdemo-${format}`}
            controls
            muted
            loop
            playsInline
            preload="none"
            poster={f.apercu}
            width={f.largeur}
            height={f.hauteur}
            aria-label="Film de la démo EnCave, une minute, avec voix off"
            onVolumeChange={(e) => {
              if (format === actif) setMuet(e.currentTarget.muted);
            }}
          >
            <source src={f.video} type="video/mp4" />
          </video>
        );
      })}
      <button type="button" className="pdemo-son" onClick={basculerSon} aria-pressed={!muet}>
        {muet ? "Activer le son" : "Couper le son"}
      </button>
    </div>
  );
}
