import type { CSSProperties } from "react";

/** Le nom qui s'écrit, lettre après lettre (design system : Loader, D-055). */
const NOM = "EnCave";

/**
 * Le seul signe de chargement de l'application.
 * Taille normale quand un écran entier charge, `sm` dans un bloc, `lg` à l'ouverture.
 * Le texte, facultatif, dit ce qui se passe quand l'attente vient d'une IA.
 */
export function Loader({ taille, texte }: { taille?: "sm" | "lg"; texte?: string }) {
  return (
    <span className={taille ? `ec-loader ec-loader--${taille}` : "ec-loader"} role="status" aria-label={texte ? undefined : "Chargement"}>
      <svg viewBox="0 0 126 34" aria-hidden="true">
        <text x="1" y="27">
          {[...NOM].map((lettre, i) => (
            <tspan key={i} style={{ "--i": i } as CSSProperties}>
              {lettre}
            </tspan>
          ))}
        </text>
      </svg>
      {texte && <span>{texte}</span>}
    </span>
  );
}
