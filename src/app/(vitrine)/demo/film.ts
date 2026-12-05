/**
 * Le film de la démo (D-103), rendu par scripts/demo-video/monter.mjs à partir des vrais écrans de la cave fictive.
 * Deux formats : l'un ou l'autre est masqué par la feuille de style selon l'écran. Rien ne se télécharge avant
 * le toucher sur « lecture » (preload="none") : la page reste légère, seule l'image d'aperçu se charge.
 */
export const FILM = {
  paysage: { video: "/demo/encave-demo-paysage.mp4", apercu: "/demo/encave-demo-paysage.jpg", largeur: 1920, hauteur: 1080 },
  portrait: { video: "/demo/encave-demo-portrait.mp4", apercu: "/demo/encave-demo-portrait.jpg", largeur: 1080, hauteur: 1920 },
} as const;

/** La musique du film est sous licence CC BY 4.0 : le crédit doit être visible là où le film est montré. */
export const CREDIT_MUSIQUE = "Musique : « Bossa Antigua », Kevin MacLeod (incompetech.com), licence CC BY 4.0.";
