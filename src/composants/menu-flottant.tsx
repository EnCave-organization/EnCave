"use client";
/**
 * Un menu « … » qui flotte au-dessus de la page (retour de Sam, 4.12.2026 : le menu d'une offre
 * débordait et passait derrière la liste). Ouvert, il se place en `position: fixed` sous le bouton,
 * ou au-dessus s'il manque de place en bas : aucune liste, aucun cadre ne peut le couper.
 * Sans JavaScript, c'est un simple `<details>` qui s'ouvre sous le bouton.
 */
import { useEffect, useRef, type ReactNode } from "react";

/** Écart entre le bouton et le menu, et marge gardée au bord de l'écran. */
const ECART_PX = 6;
const MARGE_PX = 8;

export function MenuFlottant({ className, resume, children }: { className?: string; resume: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const menu = d.querySelector<HTMLElement>(":scope > .ec-menu");
    const bouton = d.querySelector<HTMLElement>(":scope > summary");
    if (!menu || !bouton) return;

    const placer = () => {
      const b = bouton.getBoundingClientRect();
      menu.style.position = "fixed";
      menu.style.right = "auto";
      menu.style.bottom = "auto";
      // Un ancêtre en `container` devient le repère du `fixed` : on mesure son origine pour la retrancher.
      menu.style.left = "0px";
      menu.style.top = "0px";
      menu.style.animation = "none";
      const origine = menu.getBoundingClientRect();
      menu.style.animation = "";
      const l = menu.offsetWidth;
      const h = menu.offsetHeight;
      const gauche = Math.max(MARGE_PX, Math.min(b.right - l, window.innerWidth - l - MARGE_PX));
      const enBas = b.bottom + ECART_PX + h <= window.innerHeight - MARGE_PX || b.top - ECART_PX - h < MARGE_PX;
      menu.style.left = `${gauche - origine.left}px`;
      menu.style.top = `${(enBas ? b.bottom + ECART_PX : b.top - ECART_PX - h) - origine.top}px`;
      menu.dataset.cote = enBas ? "bas" : "haut";
    };
    const fermer = () => {
      d.open = false;
    };
    const dehors = (e: PointerEvent) => {
      if (!d.contains(e.target as Node)) fermer();
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key === "Escape" && d.open) {
        fermer();
        bouton.focus();
      }
    };
    const basculer = () => {
      if (d.open) {
        placer();
        document.addEventListener("pointerdown", dehors);
        document.addEventListener("keydown", echap);
        // La page défile : le menu ne suit pas le bouton, il se ferme.
        document.addEventListener("scroll", fermer, { capture: true, passive: true });
        window.addEventListener("resize", fermer);
      } else {
        document.removeEventListener("pointerdown", dehors);
        document.removeEventListener("keydown", echap);
        document.removeEventListener("scroll", fermer, { capture: true });
        window.removeEventListener("resize", fermer);
      }
    };
    d.addEventListener("toggle", basculer);
    return () => {
      d.removeEventListener("toggle", basculer);
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", echap);
      document.removeEventListener("scroll", fermer, { capture: true });
      window.removeEventListener("resize", fermer);
    };
  }, []);

  return (
    <details ref={ref} className={`menu-flottant${className ? ` ${className}` : ""}`}>
      {resume}
      {children}
    </details>
  );
}
