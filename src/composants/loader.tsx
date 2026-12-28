import type { CSSProperties } from "react";
import { LOGO_SIMPLE } from "./logo-traits";

/**
 * Le seul signe de chargement de l'application : le logo qui s'écrit, lettre après lettre (design system : Loader, D-055, D-168).
 * Taille normale quand un écran entier charge, `sm` dans un bloc, `lg` à l'ouverture.
 * Le texte, facultatif, dit ce qui se passe quand l'attente vient d'une IA.
 */
export function Loader({ taille, texte }: { taille?: "sm" | "lg"; texte?: string }) {
  return (
    <span className={taille ? `ec-loader ec-loader--${taille}` : "ec-loader"} role="status" aria-label={texte ? undefined : "Chargement"}>
      <svg className="ec-logo" viewBox={LOGO_SIMPLE.cadre} aria-hidden="true">
        {LOGO_SIMPLE.traits.map(({ d, vin }, i) => (
          <path key={i} className={vin ? "vin" : undefined} d={d} pathLength={1} style={{ "--i": i } as CSSProperties} />
        ))}
      </svg>
      {texte && <span>{texte}</span>}
    </span>
  );
}
