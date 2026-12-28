"use client";

/**
 * Le mouvement de la landing (D-095) : GSAP 3.13.0 et ScrollTrigger, importés ici et nulle part ailleurs.
 * Ce composant ne dessine rien : il anime le HTML déjà envoyé par le serveur, une fois la page affichée.
 * Reprise fidèle du script de la maquette docs/maquettes/landing/index.html (V5, retouchée par Sam).
 * Règles : transform et opacity seulement, pas d'épinglage, rien en mouvement réduit.
 */
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

declare global {
  interface Window {
    /** Posé quand l'animation tourne : le garde-fou de amorce.ts ne retire alors pas js-anim. */
    __vitrineAnimee?: boolean;
  }
}

/** Réglages du mouvement : le seul endroit où vivent les valeurs de GSAP. */
const CFG = {
  rise: 28,
  enter: 1.1,
  stagger: 0.07,
  mag: 0.32,
  seenSm: 0.15,
};

type Defaire = () => void;

const $ = <T extends Element = HTMLElement>(sel: string, racine: ParentNode = document) => racine.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, racine: ParentNode = document) => Array.from(racine.querySelectorAll<T>(sel));

export default function Animations() {
  useEffect(() => {
    const racine = $(".vitrine");
    if (!racine || matchMedia("(prefers-reduced-motion:reduce)").matches) return;

    const observateurs: IntersectionObserver[] = [];
    const nettoyages: Defaire[] = [];

    racine.classList.add("js-anim");
    window.__vitrineAnimee = true;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;

    /* ---------- déclencheurs : IntersectionObserver, jamais d'écouteur de défilement ---------- */
    function view(el: Element, fn: (visible: boolean, io: IntersectionObserver) => void, seuil = 0) {
      const io = new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting, io)), { threshold: seuil });
      io.observe(el);
      observateurs.push(io);
      return io;
    }
    function once(el: Element, fn: () => void, seuil?: number) {
      view(
        el,
        (v, io) => {
          if (v) {
            io.disconnect();
            fn();
          }
        },
        seuil,
      );
    }

    const ctx = gsap.context(() => {
      /* ---------- mots sous masque ---------- */
      function split(el: HTMLElement): HTMLElement[] {
        // Les espaces ordinaires seulement : une espace insécable garde le « ? » avec son mot.
        const t = (el.textContent ?? "").replace(/[ \t\r\n]+/g, " ").trim();
        el.setAttribute("aria-label", t);
        el.textContent = "";
        const mots: HTMLElement[] = [];
        t.split(" ").forEach((w, i, a) => {
          const s = document.createElement("span");
          s.className = "w";
          s.setAttribute("aria-hidden", "true");
          const dedans = document.createElement("span");
          dedans.className = "wi";
          dedans.textContent = w;
          s.appendChild(dedans);
          el.appendChild(s);
          if (i < a.length - 1) el.appendChild(document.createTextNode(" "));
          mots.push(dedans);
        });
        return mots;
      }
      function desplit(el: HTMLElement) {
        const t = el.getAttribute("aria-label");
        if (t === null) return;
        el.textContent = t;
        el.removeAttribute("aria-label");
        el.style.visibility = "";
      }
      const titres = $$("[data-split]");
      nettoyages.push(() => titres.forEach(desplit));

      const hero = $(".hero")!;
      const ph = $(".hero .ph")!;
      const heroH1 = $(".hero h1")!;
      const heroWords = split(heroH1);
      $$("h2[data-split]").forEach((h) => {
        const tw = gsap.from(split(h), { yPercent: 118, duration: CFG.enter + 0.2, ease: "expo.out", stagger: CFG.stagger, paused: true });
        h.style.visibility = "visible";
        once(h, () => tw.play(), CFG.seenSm);
      });

      /* entrées génériques : fondu et glissement, par lots */
      const rv = $$(".rv");
      gsap.set(rv, { opacity: 0, y: CFG.rise });
      const rvIo = new IntersectionObserver(
        (es) => {
          let n = 0;
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            rvIo.unobserve(e.target);
            gsap.to(e.target, { opacity: 1, y: 0, duration: CFG.enter, ease: "expo.out", delay: n++ * 0.09, clearProps: "transform" });
          });
        },
        { threshold: CFG.seenSm },
      );
      rv.forEach((e) => rvIo.observe(e));
      observateurs.push(rvIo);

      /* 1. hero : arrivée seulement. Rien ne s'efface ni ne s'assombrit au défilement. */
      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .from(ph, { scale: 1.22, duration: 3, ease: "power2.out" }, 0)
        .from(heroWords, { yPercent: 118, duration: 1.3, stagger: 0.07 }, 0.15)
        .fromTo(".hero .stg", { y: CFG.rise, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.12 }, 0.45);
      heroH1.style.visibility = "visible";

      /* boutons magnétiques (ordinateur) */
      if (fine) {
        $$("[data-mag]").forEach((btn) => {
          const z = btn.parentElement!;
          const bub = $(".bub", btn)!;
          const qx = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3" });
          const qy = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3" });
          const bx = gsap.quickTo(bub, "x", { duration: 0.5, ease: "power3" });
          const by = gsap.quickTo(bub, "y", { duration: 0.5, ease: "power3" });
          const bouge = (e: PointerEvent) => {
            const r = btn.getBoundingClientRect();
            const dx = e.clientX - (r.left + r.width / 2);
            const dy = e.clientY - (r.top + r.height / 2);
            qx(dx * CFG.mag);
            qy(dy * CFG.mag);
            bx(dx * CFG.mag * 0.4);
            by(dy * CFG.mag * 0.4);
          };
          const quitte = () => {
            gsap.to([btn, bub], { x: 0, y: 0, duration: 1, ease: "elastic.out(1,.4)", overwrite: true });
          };
          z.addEventListener("pointermove", bouge);
          z.addEventListener("pointerleave", quitte);
          nettoyages.push(() => {
            z.removeEventListener("pointermove", bouge);
            z.removeEventListener("pointerleave", quitte);
          });
        });
      }

      /* ---------- tout ce qui dépend du défilement ou de la taille de l'écran ----------
         scroll : la fenêtre défile (effets liés au défilement) */
      const mm = gsap.matchMedia();
      mm.add(
        {
          scroll: "(max-height:1500px)",
        },
        (mctx) => {
          const c = (mctx.conditions ?? {}) as Record<string, boolean>;
          if (c.scroll) {
            /* barre de lecture, barre du haut, photo du hero */
            gsap.to(".progress i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: document.documentElement, start: "top top", end: "bottom bottom", scrub: 0.2 } });
            const nav = $(".nav")!;
            const navAnim = gsap.to(nav, { yPercent: -170, duration: 0.55, ease: "power3.inOut", paused: true });
            let navHidden = false;
            ScrollTrigger.create({
              start: 0,
              end: "max",
              onUpdate: (self) => {
                const hide = self.direction === -1 ? false : self.scroll() > 200;
                if (hide !== navHidden) {
                  navHidden = hide;
                  if (hide) navAnim.play();
                  else navAnim.reverse();
                }
              },
            });
            gsap.to(ph, { yPercent: 9, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });

            /* appel final : cercles qui respirent */
            gsap.fromTo(".final .orb", { scale: 0.7 }, { scale: 1.15, ease: "none", stagger: 0.1, scrollTrigger: { trigger: ".final", start: "top bottom", end: "bottom bottom", scrub: true } });
          }
        },
      );
      nettoyages.push(() => mm.revert());
    }, racine);

    /* recalcul quand les polices et les images sont arrivées */
    let vivant = true;
    /* Arrivée avec une ancre (/#prix) : le recalcul coupe le défilement doux en route, on finit le trajet d'un coup. */
    const cible = location.hash.length > 1 ? document.getElementById(location.hash.slice(1)) : null;
    document.fonts?.ready.then(() => {
      if (!vivant) return;
      ScrollTrigger.refresh();
      if (!cible) return;
      scrollTo({ top: scrollY, behavior: "instant" });
      requestAnimationFrame(() => vivant && cible.scrollIntoView({ behavior: "instant" }));
    });
    const auChargement = () => ScrollTrigger.refresh();
    addEventListener("load", auChargement);

    return () => {
      vivant = false;
      removeEventListener("load", auChargement);
      observateurs.forEach((o) => o.disconnect());
      nettoyages.reverse().forEach((f) => f());
      ctx.revert();
      racine.classList.remove("js-anim");
      window.__vitrineAnimee = false;
    };
  }, []);

  return null;
}
