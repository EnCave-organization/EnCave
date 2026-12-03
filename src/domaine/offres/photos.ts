/**
 * E1.6 — Photos d'une offre. Règles métier : combien, quels formats, quel poids.
 * La maquette dit : « Une offre avec photo est réservée plus souvent. Une seule suffit pour commencer. »
 */

export type PhotoOffre = { id: string; url: string };

export const REGLES_PHOTOS = {
  /** Au-delà, la fiche devient longue à charger au téléphone du visiteur. */
  maxParOffre: 6,
  /** Formats que tous les navigateurs affichent. Le téléphone convertit ses photos en JPEG à l'envoi. */
  types: ["image/jpeg", "image/png", "image/webp"],
  /** Le navigateur réduit la photo avant l'envoi ; ce plafond protège le serveur (limite des actions : 2 Mo). */
  poidsMaxOctets: 1_500_000,
  /** Largeur ou hauteur maximale après réduction dans le navigateur. */
  coteMaxPx: 1600,
  /** Qualité JPEG après réduction (0 à 1). */
  qualiteJpeg: 0.82,
} as const;

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Pourquoi une photo est refusée, ou `null` si elle est acceptée. */
export function verifierPhoto(fichier: { type: string; taille: number }, dejaSurLOffre: number): string | null {
  if (dejaSurLOffre >= REGLES_PHOTOS.maxParOffre) {
    return `Une offre a au plus ${REGLES_PHOTOS.maxParOffre} photos. Retire une photo pour en ajouter une.`;
  }
  if (!(REGLES_PHOTOS.types as readonly string[]).includes(fichier.type)) {
    return "Ce format n'est pas pris en charge. Choisis une photo en JPEG, PNG ou WebP.";
  }
  if (fichier.taille === 0) return "Le fichier est vide.";
  if (fichier.taille > REGLES_PHOTOS.poidsMaxOctets) return "La photo est trop lourde, même réduite. Choisis-en une autre.";
  return null;
}

/** Chemin du fichier dans le stockage : rangé par cave et par offre. */
export function cheminPhoto(caveId: string, offreId: string, type: string): string {
  return `caves/${caveId}/offres/${offreId}/photo.${EXTENSIONS[type] ?? "bin"}`;
}

/** Le stockage des fichiers (Vercel Blob en production, un faux dans les tests). */
export type Stockage = {
  deposer(chemin: string, donnees: Blob, type: string): Promise<string>;
  supprimer(url: string): Promise<void>;
};

/** La photo n'a pas pu être ajoutée ; le message est montré tel quel à la cave. */
export class PhotoRefusee extends Error {}
