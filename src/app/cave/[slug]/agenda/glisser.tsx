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
import { refusDeplacement } from "@/domaine/reservations/regles";
import { deplacerDate, nouvelleFermeture } from "../calendrier-actions";
import { Prevenir } from "../reservations/prevenir";
import { deplacer } from "../reservations/actions";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";

/** Durée d'un appui long au doigt avant de pouvoir glisser (convention des téléphones). */
const APPUI_LONG_MS = 450;
/** Au-delà de ce déplacement, le doigt fait défiler la page : ce n'est pas un appui long. */
const TOLERANCE_PX = 8;
/** Pendant un glisser, la bande près du bord qui fait défiler, et la vitesse (environ 600 px par seconde). */
const BORD_PX = 56;
const PAS_DEFILE_PX = 12;
const CADENCE_DEFILE_MS = 20;

/**
 * Un même geste ne lance qu'un glisser : l'agenda semaine imbrique deux zones (créneaux d'événement,
 * réservations). La plus proche du doigt, qui reçoit l'événement en premier, le garde.
 */
const gestesPris = new WeakSet<Event>();

export type Suivi = {
  /** Appelé au début du geste, sur l'élément touché ; rend `false` si ce geste ne concerne pas l'élément. */
  commencer: (cible: HTMLElement) => boolean;
  /** Appelé pendant le geste, avec l'élément sous le pointeur. */
  survoler: (sous: Element | null) => void;
  /** Fin du geste. `bouge` : le pointeur a changé d'élément pendant le geste. */
  finir: (bouge: boolean, auDoigt: boolean) => void;
  annuler: () => void;
};

/** Le geste « appuyer et glisser », à la souris et au doigt. */
export function useGlisser(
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

    // Près du haut ou du bas de l'écran, la page défile seule : on peut glisser vers un créneau hors de vue.
    const zone = el.closest<HTMLElement>(".main");
    let dernier = { x: 0, y: 0 };
    let defile: ReturnType<typeof setInterval> | undefined;
    const arreterDefile = () => {
      clearInterval(defile);
      defile = undefined;
    };
    const defiler = (y: number) => {
      if (!zone) return;
      const r = zone.getBoundingClientRect();
      const pas = y < r.top + BORD_PX ? -PAS_DEFILE_PX : y > r.bottom - BORD_PX ? PAS_DEFILE_PX : 0;
      if (!pas) return arreterDefile();
      if (defile) return;
      defile = setInterval(() => {
        if (!actif) return arreterDefile();
        zone.scrollBy({ top: y < r.top + BORD_PX ? -PAS_DEFILE_PX : PAS_DEFILE_PX, behavior: "instant" });
        survoler(dernier.x, dernier.y);
      }, CADENCE_DEFILE_MS);
    };

    const sous = (x: number, y: number) => document.elementFromPoint(x, y)?.closest(selecteur) ?? null;
    const survoler = (x: number, y: number) => {
      dernier = { x, y };
      if (actif) defiler(y);
      const s = sous(x, y);
      if (s && s !== depart) bouge = true;
      suivi.current.survoler(s);
    };
    const finir = (auDoigt: boolean) => {
      arreterDefile();
      if (!actif) return;
      actif = false;
      ignorerClic = bouge || auDoigt;
      suivi.current.finir(bouge, auDoigt);
    };

    const souris = (e: MouseEvent) => {
      if (e.button !== 0 || gestesPris.has(e)) return;
      const cible = (e.target as Element).closest<HTMLElement>(depuis);
      if (!cible || !el.contains(cible) || !suivi.current.commencer(cible)) return;
      gestesPris.add(e);
      e.preventDefault();
      actif = true;
      bouge = false;
      depart = cible.closest(selecteur);
    };
    const sourisBouge = (e: MouseEvent) => actif && survoler(e.clientX, e.clientY);
    const sourisFin = () => finir(false);

    const doigt = (e: TouchEvent) => {
      if (gestesPris.has(e)) return;
      const cible = (e.target as Element).closest<HTMLElement>(depuis);
      if (!cible || !el.contains(cible) || e.touches.length !== 1) return;
      gestesPris.add(e);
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
      arreterDefile();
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

export function marquer(el: HTMLElement | null, selecteur: string, attribut: string, garder: (x: HTMLElement) => boolean) {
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
          <FormulaireGarde dedans action={nouvelleFermeture.bind(null, slug)} className="ec-card form">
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
          </FormulaireGarde>
        </div>
      )}
    </div>
  );
}

/** Semaine : glisser un créneau d'événement vers un autre jour. S'il a des réservations, on confirme : leurs visiteurs seront prévenus. */
export function GlisserCreneaux({ slug, retour, aujourdhui, children }: { slug: string; retour: string; aujourdhui: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [envoi, demarrer] = useTransition();
  const [aConfirmer, setAConfirmer] = useState<{ offre: string; dateId: string; vers: string; prises: number } | null>(null);
  const tuile = useRef<HTMLElement | null>(null);
  const cible = useRef<string | null>(null);
  const envoyer = (offre: string, dateId: string, vers: string) => {
    const fd = new FormData();
    fd.set("retour", retour);
    fd.set("date", vers);
    demarrer(() => deplacerDate(slug, offre, dateId, fd));
  };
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
      const prises = Number(t.dataset.prises ?? "0");
      if (prises > 0) setAConfirmer({ offre: t.dataset.offre!, dateId: t.dataset.deplacer!, vers, prises });
      else envoyer(t.dataset.offre!, t.dataset.deplacer!, vers);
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
      {aConfirmer && (
        <div className="feuille" role="dialog" aria-label="Déplacer l'événement">
          <div className="ec-card form">
            <div>
              <h2 className="ec-card-title">Déplacer l&apos;événement ?</h2>
              <p className="muted">
                Vers le {libellePlage(aConfirmer.vers, aConfirmer.vers).toLowerCase()}. {aConfirmer.prises} {aConfirmer.prises > 1 ? "personnes ont" : "personne a"} réservé :
                leurs réservations suivent. Préviens les visiteurs qui ne peuvent pas recevoir d’e-mail.
              </p>
            </div>
            <div className="sh-foot">
              <button type="button" className="ec-btn" onClick={() => setAConfirmer(null)}>
                Annuler
              </button>
              <button
                type="button"
                className="ec-btn ec-btn--primary"
                onClick={() => {
                  const c = aConfirmer;
                  setAConfirmer(null);
                  envoyer(c.offre, c.dateId, c.vers);
                }}
              >
                Déplacer
              </button>
            </div>
          </div>
        </div>
      )}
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

/**
 * E3 et D-062 — Glisser une réservation vers un autre créneau (vues jour et semaine) ou vers un autre jour,
 * à la même heure (semaine, jour agrandi du mois). Retour de Sam (4.12.2026) : sur ordinateur, on glisse dans la semaine. La cave confirme : le visiteur est prévenu.
 */
export function GlisserReservations({ slug, retour, aujourdhui, children }: { slug: string; retour: string; aujourdhui: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [choix, setChoix] = useState<{ id: string; nom: string; version: string; telephone?: string; envoi: boolean; date: string; heure: string; refus: string | null; hors: boolean } | null>(null);
  const resa = useRef<HTMLElement | null>(null);
  const cible = useRef<{ date: string; heure: string; el: HTMLElement } | null>(null);
  const CIBLES = "[data-c-heure], .ag-cell[data-date], [data-jour]";
  const effacer = () => marquer(ref.current, CIBLES, "data-cible", () => false);
  const suivi = useRef<Suivi>({
    commencer: (r) => {
      resa.current = r;
      r.setAttribute("data-glisse", "");
      return true;
    },
    survoler: (sous) => {
      const r = resa.current;
      let el = sous as HTMLElement | null;
      cible.current = null;
      // Sur la tuile d'une AUTRE offre, dans la semaine : on vise le jour, à la même heure (5.7 : avant, ce lâcher ne faisait rien).
      if (r && el?.dataset.cHeure && el.dataset.cOffre !== r.dataset.rOffre) el = el.closest<HTMLElement>("[data-jour]");
      if (r && el?.dataset.cHeure) {
        // Un autre créneau de la même offre.
        if (el.dataset.cDate! >= aujourdhui) cible.current = { date: el.dataset.cDate!, heure: el.dataset.cHeure, el };
      } else {
        // Un autre jour du mois ou de la semaine, à la même heure.
        const jour = el?.dataset.date ?? el?.dataset.jour;
        if (r && el && jour && jour >= aujourdhui) cible.current = { date: jour, heure: r.dataset.rHeure!, el };
      }
      marquer(ref.current, CIBLES, "data-cible", (x) => x === cible.current?.el);
    },
    finir: () => {
      const r = resa.current;
      const c = cible.current;
      r?.removeAttribute("data-glisse");
      effacer();
      resa.current = null;
      cible.current = null;
      if (!r || !c || (c.date === r.dataset.rDate && c.heure === r.dataset.rHeure)) return;
      // 5.7 : le créneau visé dit tout de suite s'il peut prendre ces personnes (places, blocage, fermeture), avant la confirmation.
      const vise = verifierCible(c.el, r.dataset, c.heure);
      const refus = refusDeplacement(vise, Number(r.dataset.rPers ?? "0"));
      setChoix({ id: r.dataset.reservation!, version: r.dataset.rVersion ?? "", telephone: r.dataset.rTel, envoi: r.dataset.rEnvoi === "oui", nom: r.dataset.rNom ?? "", date: c.date, heure: c.heure, refus, hors: !refus && !!vise?.hors });
    },
    annuler: () => {
      resa.current?.removeAttribute("data-glisse");
      effacer();
    },
  });
  useGlisser(ref, "[data-reservation]", CIBLES, suivi);
  return (
    <div ref={ref} className="glisser">
      {children}
      {choix && (
        <div className="feuille" role="dialog" aria-label="Déplacer la réservation">
          <form action={deplacer.bind(null, slug, choix.id)} className="ec-card form">
            <input type="hidden" name="version" value={choix.version} />
            <input type="hidden" name="retour" value={retour} />
            <input type="hidden" name="date" value={choix.date} />
            <input type="hidden" name="heure" value={choix.heure} />
            <div>
              <h2 className="ec-card-title">{choix.refus ? "Impossible de la déplacer là" : "Déplacer la réservation ?"}</h2>
              <p className="muted">
                {choix.nom} : {libellePlage(choix.date, choix.date).toLowerCase()}, {choix.heure}.{" "}
                {choix.refus ? "" : choix.envoi ? "Le visiteur reçoit un message avec la nouvelle heure." : <Prevenir telephone={choix.telephone} />}
              </p>
              {choix.refus && (
                <p className="banner banner--attention" role="alert">
                  <span className="t">{choix.refus}</span>
                </p>
              )}
              {choix.hors && (
                <p className="banner banner--warn" role="status">
                  <span className="t">
                    <b>Hors horaires</b>
                    Cette offre n&apos;est pas prévue ce jour-là à {choix.heure}. Vérifie l&apos;heure avant de déplacer.
                  </span>
                </p>
              )}
            </div>
            <div className="sh-foot">
              <button type="button" className="ec-btn" onClick={() => setChoix(null)}>
                Annuler
              </button>
              <button type="submit" className="ec-btn ec-btn--primary" disabled={choix.refus !== null}>
                {choix.envoi ? "Déplacer et prévenir" : "Déplacer"}
              </button>
              <AttenteEnvoi />
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/**
 * Le créneau visé par le glisser, tel que l'agenda le montre : une tuile (ou une carte) du même jour, ou, pour un jour de la semaine,
 * la tuile de la même offre à la même heure. `null` : la vue ne montre pas ses places (mois), le serveur décide.
 * `hors` : l'offre n'a pas ce créneau dans ses horaires (heure libre, E3). Une offre sur demande n'a pas d'horaires.
 */
function verifierCible(el: HTMLElement, r: DOMStringMap, heure: string): { existe: boolean; restantes: number; etat: string; hors: boolean } | null {
  const tuile = el.dataset.cHeure ? el : (Array.from(el.querySelectorAll<HTMLElement>("[data-c-heure]")).find((t) => t.dataset.cOffre === r.rOffre && t.dataset.cHeure === heure) ?? null);
  if (tuile) return { existe: true, restantes: Number(tuile.dataset.cRestantes ?? "0"), etat: tuile.dataset.cEtat ?? "ouvert", hors: tuile.dataset.cHors !== undefined };
  if (el.dataset.rGrille?.split(" ").includes(r.reservation!)) return null;
  return { existe: false, restantes: 0, etat: el.dataset.ferme === undefined ? "" : "ferme", hors: r.rDemande === undefined };
}
