import { useEffectEvent, useEffect, useState, useRef, type MouseEvent as Clic, type RefObject } from "react";
import type { ModeDisponibilite } from "@/domaine/calendrier/choix";
import type { ModePrix, TypeOffre } from "@/domaine/offres/choix";
import type { PhotoChoisie } from "./photo-creation";
import type { Offre } from "@/domaine/offres/regles";

export type Plages = {
  heures: { heure: string; jours: number[] }[];
  dates: { date: string; heure: string }[];
  nouvelleHeure: string;
  nouvelleDate: { date: string; heure: string };
};

export type Reprise = {
  photo?: PhotoChoisie;
  photoAttendue?: boolean;
  champs: [string, string][];
  etape: number;
  type: TypeOffre;
  modePrix: ModePrix;
  paiement: Offre["modePaiement"];
  modeDispo: ModeDisponibilite;
  plages: Plages;
  traductions: Record<string, string>;
};

const prefixe = "encave:creation:";
const cle = (slug: string) => prefixe + "v1:" + slug;

export function effacerCreations() {
  try {
    for (const nom of Object.keys(sessionStorage)) {
      if (nom.startsWith(prefixe)) sessionStorage.removeItem(nom);
    }
  } catch { /* stockage désactivé */ }
}

export function lireReprise(slug: string): Reprise | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(cle(slug)) ?? "null");
    if (!r) return null;
    const url = sessionStorage.getItem(cle(slug) + ":photo");
    if (url && /^data:image\/(jpeg|png|webp);base64,/.test(url)) {
      const octets = Uint8Array.from(atob(url.split(",")[1]), c => c.charCodeAt(0));
      const type = url.slice(5, url.indexOf(";"));
      r.photo = { url, blob: new Blob([octets], { type }), nom: "offre." + type.split("/")[1] };
    }
    return Array.isArray(r?.champs) && r.plages && Number.isInteger(r.etape) && r.etape >= 0 && r.etape < 6 ? r : null;
  } catch {
    return null;
  }
}

/** Le stockage peut être désactivé. On garde alors au moins l’avertissement de sortie. */
export function useReprise(slug: string, formulaire: RefObject<HTMLFormElement | null>, reprise: Reprise | null) {
  const [photoPerdue, signalerPerte] = useState(!!reprise?.photoAttendue && !reprise.photo);
  const photoAttendue = useRef(!!reprise?.photoAttendue);
  const modifie = useRef(!!reprise);
  function effacer() {
    modifie.current = false;
    try {
      sessionStorage.removeItem(cle(slug));
      sessionStorage.removeItem(cle(slug) + ":photo");
    } catch { /* stockage désactivé */ }
  }

  const enAttente = useRef(false);
  function garder() {
    if (enAttente.current) return;
    enAttente.current = true;
    if (!modifie.current) {
      try { sessionStorage.removeItem(cle(slug) + ":photo"); } catch { /* stockage désactivé */ }
    }
    modifie.current = true;
    queueMicrotask(() => {
      enAttente.current = false;
      const form = formulaire.current;
      if (!form || !modifie.current) return;
      const champs = [...new FormData(form)].filter((p): p is [string, string] => typeof p[1] === "string");
      const plages = form.querySelector<HTMLElement>(".creneaux-saisie")?.dataset.plages;
      if (!plages) return;
      const saisie = { ...JSON.parse(form.dataset.choix!), plages: JSON.parse(plages), champs, photoAttendue: photoAttendue.current };
      try { sessionStorage.setItem(cle(slug), JSON.stringify(saisie)); } catch { /* stockage désactivé */ }
    });
  }
  const garderAvantHydratation = useEffectEvent(garder);

  useEffect(() => {
    const form = formulaire.current;
    if (!form) return;
    // Une frappe avant hydratation n’a pas déclenché notre gestionnaire React.
    if (!reprise && [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input[name=titre], textarea")].some(champ =>
      champ.value !== champ.defaultValue
    )) garderAvantHydratation();
    const chemin = location.pathname;
    let retourRefuse = false;
    function avertir(e: BeforeUnloadEvent) {
      if (!modifie.current) return;
      e.preventDefault();
      e.returnValue = true;
    }
    function quitter(e: MouseEvent) {
      const lien = e.target instanceof Element && e.target.closest("a");
      if (!modifie.current || !lien || lien.hasAttribute("data-abandon") || lien.target || lien.pathname === chemin || e.ctrlKey || e.metaKey) return;
      if (!confirm("Quitter cette offre non enregistrée ?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function retour(e: PopStateEvent) {
      if (retourRefuse && location.pathname === chemin) {
        retourRefuse = false;
        e.stopImmediatePropagation();
        return;
      }
      if (!modifie.current || location.pathname === chemin) return;
      if (!confirm("Quitter cette offre non enregistrée ?")) {
        e.stopImmediatePropagation();
        retourRefuse = true;
        history.forward();
      }
    }
    window.addEventListener("beforeunload", avertir);
    window.addEventListener("popstate", retour, true);
    document.addEventListener("click", quitter, true);
    return () => {
      window.removeEventListener("beforeunload", avertir);
      window.removeEventListener("popstate", retour, true);
      document.removeEventListener("click", quitter, true);
    };
  }, [formulaire, reprise]);

  function abandonner(e: Clic) {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (modifie.current && !confirm("Abandonner cette offre et effacer la saisie ?")) return e.preventDefault();
    effacer();
  }

  // La photo réduite est écrite une seule fois, séparément des champs.
  function garderPhoto(url?: string) {
    photoAttendue.current = !!url;
    garder();
    try {
      const nom = cle(slug) + ":photo";
      sessionStorage.removeItem(nom);
      if (url) sessionStorage.setItem(nom, url);
      signalerPerte(false);
    } catch { signalerPerte(!!url); }
  }

  return { garder, garderPhoto, abandonner, effacer, photoPerdue };
}
