"use client";
/**
 * E5.2 — Dans le site de la cave, le module vit dans un cadre (iframe). Il dit sa hauteur à la page
 * qui l'accueille (`public/module.js`) : pas de double barre de défilement. Seul code du navigateur du module.
 *
 * On mesure le module lui-même (`main.hpage`), pas le `body` : le corps de la page a la hauteur du cadre
 * (styles de l'application), il ne grandit ni ne rétrécit avec les étapes (campagne E5 de la secrétaire).
 */
import { useEffect, useRef } from "react";

export function Hauteur() {
  const repere = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (window.parent === window) return;
    const bloc = repere.current?.closest("main");
    if (!bloc) return;
    let derniere = 0;
    const dire = () => {
      const hauteur = Math.ceil(bloc.getBoundingClientRect().height + bloc.offsetTop);
      if (hauteur === derniere) return;
      derniere = hauteur;
      window.parent.postMessage({ encave: "hauteur", hauteur }, "*");
    };
    const o = new ResizeObserver(dire);
    o.observe(bloc);
    dire();
    return () => o.disconnect();
  }, []);
  return <span ref={repere} hidden />;
}
