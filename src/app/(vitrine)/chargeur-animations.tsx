"use client";

import dynamic from "next/dynamic";

/**
 * GSAP et ScrollTrigger (D-095) ne sont pas dans le premier chargement : le navigateur les demande après l'affichage de la page.
 * La page est complète et lisible sans eux.
 */
const Animations = dynamic(() => import("./animations"), { ssr: false });

export function ChargeurAnimations() {
  return <Animations />;
}
