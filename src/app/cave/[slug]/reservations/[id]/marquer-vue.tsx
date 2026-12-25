"use client";
import { useEffect } from "react";
import { ouvrirFiche } from "../actions";

/**
 * E4.7 — La fiche est vraiment à l'écran : la réservation n'est plus « Nouvelle ». Jamais pendant le rendu :
 * Next précharge les liens, et compterait une ouverture que personne n'a faite.
 */
export function MarquerVue({ slug, id }: { slug: string; id: string }) {
  useEffect(() => {
    // Sans réseau, la pastille reste : la prochaine ouverture la retirera.
    ouvrirFiche(slug, id).catch(() => {});
  }, [slug, id]);
  return null;
}
