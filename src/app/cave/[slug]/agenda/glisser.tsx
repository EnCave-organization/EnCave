"use client";
/**
 * Glisser dans l'agenda, comme dans un agenda de bureau (demande de Sam, 3.12.2026) :
 * - dans le mois, glisser sur plusieurs jours propose de les fermer (E2.4) ;
 * - dans la semaine, glisser un créneau d'événement (date précise, E2.2) le déplace vers un autre jour.
 * À la souris : on appuie et on glisse. Au doigt : appui long, puis on glisse (sinon la page défile).
 * Sans JavaScript, tout reste faisable avec les liens et les boutons.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { Loader } from "@/composants/loader";
import { libellePlage } from "@/domaine/calendrier/format";
import { deplacerDate, nouvelleFermeture } from "../calendrier-actions";

/** Durée d'un appui long au doigt avant de pouvoir glisser (convention des téléphones). */
const APPUI_LONG_MS = 450;
/** Au-delà de ce déplacement, le doigt fait défiler la page : ce n'est pas un appui long. */
const TOLERANCE_PX = 8;

type Suivi = {
  /** Appelé au début du geste, sur l'élément touché ; rend `false` si ce geste ne concerne pas l'élément. */
  commencer: (cible: HTMLElement) => boolean;
  /** Appelé pendant le geste, avec l'élément sous le pointeur. */
  survoler: (sous: Element | null) => void;
  /** Fin du geste. `bouge` : le pointeur a changé d'élément pendant le geste. */
  finir: (bouge: boolean, auDoigt: boolean) => void;
  annuler: () => void;
};

/** Le geste « appuyer et glisser », à la souris et au doigt. */
function useGlisser(
  conteneur: React.RefObject<HTMLDivElement | null>,
  /** Ce qu'on peut saisir pour commencer le geste. */
  depuis: string,
  /** Ce qu'on survole pendant le geste (jours). */
  selecteur: string,
  suivi: React.RefObject<Suivi>,
) {
  useEffect(() => {
    const el = conteneur.current;
    if (!el) return;
    let actif = false;
    let bouge = false;
    let depart: Element | null = null;
    let minuterie: ReturnType<typeof setTimeout> | undefined;
    let origine = { x: 0, y: 0 };
    let ignorerClic = false;

    const sous = (x: number, y: number) => document.elementFromPoint(x, y)?.closest(selecteur) ?? null;
    const survoler = (x: number, y: number) => {
      const s = sous(x, y);
      if (s && s !== depart) bouge = true;
      suivi.current.survoler(s);
    };
    const finir = (auDoigt: boolean) => {
      if (!actif) return;
      actif = false;
      ignorerClic = bouge || auDoigt;
      suivi.current.finir(bouge, auDoigt);
    };

    const souris = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const cible = (e.target as Element).closest<HTMLElement>(depuis);
      if (!cible || !el.contains(cible) || !suivi.current.commencer(cible)) return;
      e.preventDefault();
      actif = true;
      bouge = false;
      depart = cible.closest(selecteur);
    };
    const sourisBouge = (e: MouseEvent) => actif && survoler(e.clientX, e.clientY);
    const sourisFin = () => finir(false);

    const doigt = (e: TouchEvent) => {
      const cible = (e.target as Element).closest<HTMLElement>(depuis);
      if (!cible || !el.contains(cible) || e.touches.length !== 1) return;
      origine = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      minuterie = setTimeout(() => {
        if (!suivi.current.commencer(cible)) return;
        actif = true;
        bouge = false;
        depart = cible.closest(selecteur);
        navigator.vibrate?.(10);
      }, APPUI_LONG_MS);
    };
    const doigtBouge = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!actif) {
        if (Math.hypot(t.clientX - origine.x, t.clientY - origine.y) > TOLERANCE_PX) clearTimeout(minuterie);
        return;
      }
      e.preventDefault();
      survoler(t.clientX, t.clientY);
    };
    const doigtFin = () => {
      clearTimeout(minuterie);
      finir(true);
    };
    // Le navigateur a repris le geste (défilement, appel) : on annule, rien ne part.
    const doigtAnnule = () => {
      clearTimeout(minuterie);
      if (!actif) return;
      actif = false;
      suivi.current.annuler();
    };
    const clic = (e: MouseEvent) => {
      if (!ignorerClic) return;
      ignorerClic = false;
      e.preventDefault();
      e.stopPropagation();
    };
    // Un appui long ouvre sinon le menu du navigateur sur un lien.
    const menu = (e: Event) => actif && e.preventDefault();
    const echap = (e: KeyboardEvent) => {
      if (e.key === "Escape" && actif) {
        actif = false;
        suivi.current.annuler();
      }
    };

    el.addEventListener("mousedown", souris);
    window.addEventListener("mousemove", sourisBouge);
    window.addEventListener("mouseup", sourisFin);
    el.addEventListener("touchstart", doigt, { passive: true });
    el.addEventListener("touchmove", doigtBouge, { passive: false });
    el.addEventListener("touchend", doigtFin);
    el.addEventListener("touchcancel", doigtAnnule);
    el.addEventListener("click", clic, true);
    el.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", echap);
    return () => {
      clearTimeout(minuterie);
      el.removeEventListener("mousedown", souris);
      window.removeEventListener("mousemove", sourisBouge);
      window.removeEventListener("mouseup", sourisFin);
      el.removeEventListener("touchstart", doigt);
      el.removeEventListener("touchmove", doigtBouge);
      el.removeEventListener("touchend", doigtFin);
      el.removeEventListener("touchcancel", doigtAnnule);
      el.removeEventListener("click", clic, true);
      el.removeEventListener("contextmenu", menu);
      window.removeEventListener("keydown", echap);
    };
  }, [conteneur, depuis, selecteur, suivi]);
}

function marquer(el: HTMLElement | null, selecteur: string, attribut: string, garder: (x: HTMLElement) => boolean) {
  el?.querySelectorAll<HTMLElement>(selecteur).forEach((x) => x.toggleAttribute(attribut, garder(x)));
}

/** Mois : glisser sur des jours pour les fermer. */
export function GlisserPlage({ slug, retour, aujourdhui, children }: { slug: string; retour: string; aujourdhui: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [plage, setPlage] = useState<{ du: string; au: string } | null>(null);
  const debut = useRef("");
  const fin = useRef("");
  const ordonnee = () => (debut.current <= fin.current ? [debut.current, fin.current] : [fin.current, debut.current]);
  const peindre = () => {
    const [a, b] = ordonnee();
    marquer(ref.current, "[data-date]", "data-choisi", (x) => x.dataset.date! >= a && x.dataset.date! <= b);
  };
  const effacer = () => marquer(ref.current, "[data-date]", "data-choisi", () => false);
  const suivi = useRef<Suivi>({
    commencer: (cible) => {
      // On ne ferme pas le passé.
      if (cible.dataset.date! < aujourdhui) return false;
      debut.current = fin.current = cible.dataset.date!;
      peindre();
      return true;
    },
    survoler: (sous) => {
      const d = (sous as HTMLElement | null)?.dataset.date;
      if (!d) return;
      fin.current = d < aujourdhui ? aujourdhui : d;
      peindre();
    },
    finir: (bouge, auDoigt) => {
      if (!bouge && !auDoigt) return effacer();
      const [du, au] = ordonnee();
      setPlage({ du, au });
    },
    annuler: () => effacer(),
  });
  useGlisser(ref, "[data-date]", "[data-date]", suivi);
  const fermer = () => {
    setPlage(null);
    effacer();
  };

  return (
    <div ref={ref} className="glisser">
      {children}
      {plage && (
        <div className="feuille" role="dialog" aria-label="Fermer ces jours">
          <form action={nouvelleFermeture.bind(null, slug)} className="ec-card form">
            <input type="hidden" name="retour" value={retour} />
            <input type="hidden" name="du" value={plage.du} />
            <input type="hidden" name="au" value={plage.au} />
            <div>
              <h2 className="ec-card-title">Fermer ces jours ?</h2>
              <p className="muted">{libellePlage(plage.du, plage.au)}. Aucune offre ne sera proposée.</p>
            </div>
            <label className="ec-field">
              <span className="ec-label">Motif</span>
              <input className="ec-input" name="motif" placeholder="Ex. : vendanges" required autoFocus />
            </label>
            <div className="sh-foot">
              <button type="button" className="ec-btn" onClick={fermer}>
                Annuler
              </button>
              <button type="submit" className="ec-btn ec-btn--primary">
                Fermer ces jours
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/** Semaine : glisser un créneau d'événement vers un autre jour. */
export function GlisserCreneaux({ slug, retour, aujourdhui, children }: { slug: string; retour: string; aujourdhui: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [envoi, demarrer] = useTransition();
  const tuile = useRef<HTMLElement | null>(null);
  const cible = useRef<string | null>(null);
  const suivi = useRef<Suivi>({
    commencer: (t) => {
      tuile.current = t;
      t.setAttribute("data-glisse", "");
      return true;
    },
    survoler: (sous) => {
      const jour = (sous as HTMLElement | null)?.closest<HTMLElement>("[data-jour]")?.dataset.jour ?? null;
      cible.current = jour && jour >= aujourdhui ? jour : null;
      marquer(ref.current, "[data-jour]", "data-cible", (x) => x.dataset.jour === cible.current);
    },
    finir: () => {
      const t = tuile.current;
      const vers = cible.current;
      t?.removeAttribute("data-glisse");
      marquer(ref.current, "[data-jour]", "data-cible", () => false);
      tuile.current = null;
      cible.current = null;
      if (!t || !vers || vers === t.dataset.date) return;
      const fd = new FormData();
      fd.set("retour", retour);
      fd.set("date", vers);
      demarrer(() => deplacerDate(slug, t.dataset.offre!, t.dataset.deplacer!, fd));
    },
    annuler: () => {
      tuile.current?.removeAttribute("data-glisse");
      marquer(ref.current, "[data-jour]", "data-cible", () => false);
    },
  });
  useGlisser(ref, "[data-deplacer]", "[data-jour]", suivi);
  return (
    <div ref={ref} className="glisser">
      {children}
      {envoi &&
        createPortal(
          <span className="attente-page">
            <Loader />
          </span>,
          document.body,
        )}
    </div>
  );
}
