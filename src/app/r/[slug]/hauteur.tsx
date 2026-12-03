"use client";
/**
 * E5.2 — Dans le site de la cave, le module vit dans un cadre (iframe). Il dit sa hauteur à la page
 * qui l'accueille (`public/module.js`) : pas de double barre de défilement. Seul code du navigateur du module.
 */
import { useEffect } from "react";

export function Hauteur() {
  useEffect(() => {
    if (window.parent === window) return;
    const dire = () => window.parent.postMessage({ encave: "hauteur", hauteur: Math.ceil(document.documentElement.scrollHeight) }, "*");
    const o = new ResizeObserver(dire);
    o.observe(document.body);
    dire();
    return () => o.disconnect();
  }, []);
  return null;
}
