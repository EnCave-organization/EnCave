import type { MetadataRoute } from "next";

/**
 * L'icône posée sur l'écran d'accueil d'un téléphone (D-168).
 * Pas de `start_url` : ce fichier sert aussi aux pages de réservation des caves, et un raccourci doit rouvrir la page gardée.
 * `browser` : EnCave reste une page du navigateur, avec son bouton retour.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EnCave",
    short_name: "EnCave",
    display: "browser",
    background_color: "#f6f0e6",
    theme_color: "#fbf7f1",
    icons: [192, 512].flatMap((t) =>
      (["any", "maskable"] as const).map((purpose) => ({ src: `/icones/encave-${t}.png`, sizes: `${t}x${t}`, type: "image/png", purpose })),
    ),
  };
}
