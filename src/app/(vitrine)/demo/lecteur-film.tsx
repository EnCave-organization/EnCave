"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { FILM } from "./film";

/** Même règle que la feuille de style : le film portrait sert aux téléphones tenus debout. */
const REQUETE_PORTRAIT = "(max-width: 700px) and (orientation: portrait)";
const REQUETE_MOUVEMENT_REDUIT = "(prefers-reduced-motion: reduce)";

/** Suit une requête média du navigateur (sans effet de bord au rendu). */
function suivre(requete: string) {
  return {
    abonner: (surChangement: () => void) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const liste = window.matchMedia(requete);
      liste.addEventListener("change", surChangement);
      return () => liste.removeEventListener("change", surChangement);
    },
    lire: () => typeof window.matchMedia === "function" && window.matchMedia(requete).matches,
  };
}
const portrait = suivre(REQUETE_PORTRAIT);
const mouvementReduit = suivre(REQUETE_MOUVEMENT_REDUIT);

/**
 * Le film de la démo, lancé tout seul et sans le son (les navigateurs n'acceptent pas mieux), avec un bouton
 * bien visible pour remettre le son. Mouvement réduit demandé : rien ne démarre seul, la personne lance le film.
 * Une seule vidéo démarre : celle que la feuille de style montre, l'autre ne télécharge rien.
 */
export function LecteurFilm() {
  const refs = useRef<Record<"paysage" | "portrait", HTMLVideoElement | null>>({ paysage: null, portrait: null });
  // Côté serveur et avant l'hydratation : pas de format choisi, mouvement réduit supposé (rien ne démarre avant de savoir).
  const estPortrait = useSyncExternalStore(portrait.abonner, portrait.lire, () => false);
  const reduit = useSyncExternalStore(mouvementReduit.abonner, mouvementReduit.lire, () => true);
  const format: "paysage" | "portrait" = estPortrait ? "portrait" : "paysage";
  const [muet, setMuet] = useState(true);

  useEffect(() => {
    if (reduit) return;
    // Si le navigateur refuse de lancer tout seul, les commandes de la vidéo restent là.
    refs.current[format]?.play?.()?.catch(() => {});
  }, [format, reduit]);

  function basculerSon() {
    const demande = !muet;
    setMuet(demande);
    // Le son se remet par un geste de la personne : c'est le moment où le navigateur accepte de relancer la lecture.
    if (!demande) refs.current[format]?.play?.()?.catch(() => {});
  }

  return (
    <div className="pdemo-film">
      {(["paysage", "portrait"] as const).map((f) => {
        const infos = FILM[f];
        return (
          <video
            key={f}
            ref={(el) => {
              refs.current[f] = el;
            }}
            className={`pdemo-${f}`}
            controls
            muted={muet}
            loop
            playsInline
            preload={f === format && !reduit ? "auto" : "none"}
            poster={infos.apercu}
            width={infos.largeur}
            height={infos.hauteur}
            aria-label="Film de la démo EnCave, une minute, avec voix off"
            onVolumeChange={(e) => {
              if (f === format) setMuet(e.currentTarget.muted);
            }}
          >
            <source src={infos.video} type="video/mp4" />
          </video>
        );
      })}
      <button type="button" className="pdemo-son" onClick={basculerSon} aria-pressed={!muet}>
        {muet ? "Activer le son" : "Couper le son"}
      </button>
    </div>
  );
}
