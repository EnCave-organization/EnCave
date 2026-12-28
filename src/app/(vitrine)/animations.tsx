"use client";

/**
 * Le mouvement de la landing (D-095) : GSAP 3.13.0 et ScrollTrigger, importés ici et nulle part ailleurs.
 * Ce composant ne dessine rien : il anime le HTML déjà envoyé par le serveur, une fois la page affichée.
 * Reprise fidèle du script de la maquette docs/maquettes/landing/index.html (V5, retouchée par Sam).
 * Règles : transform et opacity seulement, pas d'épinglage (le téléphone « collant » est du CSS),
 * séquences de la démo et de l'assistant jouées par IntersectionObserver, rien en mouvement réduit.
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
  giant: 46,
  tiltY: 12,
  tiltX: 5,
  tiltMobile: 0.35,
  scrub: 0.6,
  mag: 0.32,
  roll: 0.85,
  rollStagger: 0.05,
  loopHold: 3.2,
  trace: 4.5,
  seen: 0.3,
  seenSm: 0.15,
  veille: 0.62,
};

type Mode = "normal" | "founder";
type Defaire = () => void;
/** Une machine à écrire : texte entier, partie déjà écrite, partie à venir (elle garde la place). */
type Ecriture = { plein: string; ecrit: HTMLElement; reste: HTMLElement };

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

      /* ---------- machine à écrire, sans bouger la mise en page ---------- */
      const ecritures = new WeakMap<Element, Ecriture>();
      function prep(el: HTMLElement): Ecriture {
        let e = ecritures.get(el);
        if (e) return e;
        const plein = el.textContent ?? "";
        el.innerHTML = '<span class="to"></span><span class="tf"></span>';
        e = { plein, ecrit: el.firstChild as HTMLElement, reste: el.lastChild as HTMLElement };
        e.reste.textContent = plein;
        ecritures.set(el, e);
        return e;
      }
      function typeAt(tl: gsap.core.Timeline, el: HTMLElement, at: number, dur: number, live?: boolean) {
        const e = prep(el);
        const o = { i: 0 };
        tl.fromTo(
          o,
          { i: 0 },
          {
            i: e.plein.length,
            duration: dur,
            ease: "none",
            immediateRender: false,
            onStart: live ? () => el.classList.add("typing") : undefined,
            onComplete: live ? () => el.classList.remove("typing") : undefined,
            onUpdate: () => {
              const n = Math.round(o.i);
              e.ecrit.textContent = e.plein.slice(0, n);
              e.reste.textContent = e.plein.slice(n);
            },
          },
          at,
        );
        tl.set(e.ecrit, { textContent: "" }, 0);
      }
      function untype(el: HTMLElement) {
        const e = ecritures.get(el);
        if (!e) return;
        el.textContent = e.plein;
        ecritures.delete(el);
      }

      /* ---------- 4. démo : une réservation se joue en boucle tant que la scène est visible ---------- */
      const stage = $(".stage")!;
      const ecran = $(".stage .screen")!;
      const fing = $("#fing")!;
      const slot = $("#slot")!;
      const cta = $("#cta")!;
      const fill = $(".fill", slot)!;
      const done = $(".done", cta)!;
      const notif = $(".notif")!;
      const veille = $(".veille")!;
      function at(el: HTMLElement) {
        let x = el.offsetWidth / 2;
        let y = el.offsetHeight / 2;
        let n: HTMLElement | null = el;
        while (n && n !== ecran) {
          x += n.offsetLeft;
          y += n.offsetTop;
          n = n.offsetParent as HTMLElement | null;
        }
        return { x, y };
      }
      function hold() {
        gsap.set(fill, { opacity: 0 });
        gsap.set(done, { opacity: 0 });
        gsap.set(fing, { opacity: 0, scale: 1, x: () => ecran.offsetWidth * 0.85, y: () => ecran.offsetHeight * 0.92 });
        gsap.set(notif, { y: -24, scale: 0.92, opacity: 0 });
        gsap.set(veille, { opacity: CFG.veille });
      }
      hold();
      const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.8, onRepeat: hold });
      loop
        .to(fing, { opacity: 1, x: () => at(slot).x, y: () => at(slot).y, duration: 1, ease: "power3.out" }, 0.4)
        .to(fing, { scale: 0.72, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" })
        .to(fill, { opacity: 1, duration: 0.35, ease: "power2.out" }, "<.1")
        .to(fing, { x: () => at(cta).x, y: () => at(cta).y, duration: 0.8, ease: "power3.inOut" }, "+=.5")
        .to(fing, { scale: 0.72, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" })
        .to(done, { opacity: 1, duration: 0.35, ease: "power2.out" }, "<.1")
        .to(fing, { opacity: 0, duration: 0.3 }, "+=.1")
        /* le téléphone du vigneron s'allume, vibre, et l'e-mail se pose sur l'écran verrouillé */
        .to(veille, { opacity: 0, duration: 0.4, ease: "power2.out" }, "+=.15")
        .to(notif, { y: 0, scale: 1, opacity: 1, duration: 0.7, ease: "back.out(1.5)" }, "<.1")
        .to(".tele.cave .phone", { keyframes: { x: [0, -3, 3, -3, 3, -2, 2, 0] }, duration: 0.45, ease: "none" }, "<")
        .to(notif, { opacity: 0, duration: 0.5, ease: "power2.in" }, "+=4")
        .to(veille, { opacity: CFG.veille, duration: 0.6, ease: "power2.inOut" }, "<.2");
      view(stage, (v) => (v ? loop.play() : loop.pause()), 0.35);

      /* ---------- 5. assistant : l'e-mail s'écrit, la réponse se prépare, puis la frappe recommence ----------
         Ordinateur : la frappe joue (e-mail ≈ 1,2 s, réponse dès ≈ 1,4 s, frappe ≈ 1,2 s). En fin de boucle, seule la frappe repart :
         aucun bloc ne s'efface, aucun grand vide sombre.
         Téléphone (< 900 px) : l'e-mail et la réponse restent écrits ; seuls les créneaux et le bouton « Envoyer » s'animent. */
      function assistant(large: boolean): Defaire {
        const mails = $("#mails")!;
        const chips = $$(".chip", mails);
        const send = $("#send")!;
        const mailDe = $("#mail-de")!;
        const replyDe = $("#reply-de")!;
        const resetMail = () => {
          chips.forEach((c) => c.classList.remove("lit"));
          send.classList.remove("armed");
        };
        resetMail();
        const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: CFG.loopHold, defaults: { ease: "expo.out" }, onRepeat: resetMail });
        let t = 0;
        if (large) {
          gsap.set("#prep", { opacity: 0, y: 12, scale: 0.85 });
          gsap.set("#mail-fr", { opacity: 0 });
          gsap.set(chips, { opacity: 0.35 });
          gsap.set(".send", { opacity: 0 });
          typeAt(tl, mailDe, 0, 1.2, true);
          tl.to("#mail-fr", { opacity: 1, duration: 0.5 }, 1.2).to("#prep", { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: "back.out(2)" }, 1.3);
          typeAt(tl, replyDe, 1.4, 1.2, true);
          t = 2.7;
        }
        chips.forEach((c, i) => {
          const quand = t + i * 0.28;
          if (large) tl.to(c, { opacity: 1, duration: 0.6 }, quand);
          tl.call(() => c.classList.add("lit"), undefined, quand);
        });
        if (large) tl.to(".send", { opacity: 1, duration: 0.6 }, t + 0.6);
        tl.call(() => send.classList.add("armed"), undefined, t + 0.7);
        tl.to({}, { duration: 0.4 }, t + 0.7);
        const io = view(mails, (v) => (v ? tl.play() : tl.pause()), large ? 0.15 : 0.35);
        return () => {
          io.disconnect();
          tl.kill();
          resetMail();
          [mailDe, replyDe].forEach((e) => {
            untype(e);
            e.classList.remove("typing");
          });
          gsap.set(["#prep", "#mail-fr", ".send", ...chips], { clearProps: "all" });
        };
      }

      /* ---------- 6. prix : cascade, et chiffres qui roulent quand l'interrupteur change (état dans React) ---------- */
      const plans = $("#plans")!;
      const P2 = $$(".plan").map((p) => {
        const nvEl = $(".nv", p)!;
        const fvEl = $(".fv", p)!;
        return { nv: $$(".dg", nvEl), fv: $$(".dg", fvEl), nvEl, fvEl, u: $(".u", p)!, was: $(".was", p)! };
      });
      function rouler(m: Mode, instant: boolean) {
        const f = m === "founder";
        P2.forEach((p) => {
          const sortant = f ? p.nv : p.fv;
          const entrant = f ? p.fv : p.nv;
          const dw = p.nvEl.offsetWidth - p.fvEl.offsetWidth;
          if (instant) {
            gsap.set(sortant, { yPercent: -115, autoAlpha: 0 });
            gsap.set(entrant, { yPercent: 0, autoAlpha: 1 });
            gsap.set(p.u, { x: f ? -dw : 0 });
            gsap.set(p.was, { opacity: f ? 1 : 0 });
            return;
          }
          gsap.to(sortant, { yPercent: -115, autoAlpha: 0, duration: CFG.roll * 0.7, ease: "power3.in", stagger: CFG.rollStagger, overwrite: true });
          gsap.fromTo(entrant, { yPercent: 115, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: CFG.roll, ease: "expo.out", stagger: CFG.rollStagger, delay: 0.25, overwrite: true });
          gsap.to(p.u, { x: f ? -dw : 0, duration: CFG.roll, ease: "expo.out", delay: 0.2, overwrite: "auto" });
          gsap.to(p.was, { opacity: f ? 1 : 0, duration: 0.6, ease: "power2.out" });
        });
      }
      const modeActuel = (): Mode => (plans.dataset.mode === "founder" ? "founder" : "normal");
      let modeVu = modeActuel();
      /* l'état de départ vient de React (prix fondateur tant qu'il reste des places) : on le pose des deux côtés */
      rouler(modeVu, true);
      const suitMode = new MutationObserver(() => {
        const m = modeActuel();
        if (m === modeVu) return;
        modeVu = m;
        rouler(m, false);
      });
      suitMode.observe(plans, { attributes: true, attributeFilter: ["data-mode"] });
      nettoyages.push(() => suitMode.disconnect());
      const cas = gsap.from(".plan.cas", { y: 110, opacity: 0, scale: 0.95, duration: 1.3, ease: "expo.out", stagger: 0.16, clearProps: "transform", paused: true });
      once(plans, () => cas.play(), CFG.seenSm);

      /* ---------- 7. Fait à Fully : le grand texte défile de côté, sans fin, quand on le voit ---------- */
      const gtw = gsap.fromTo("#gtrack", { xPercent: 0 }, { xPercent: -50, duration: CFG.giant, ease: "none", repeat: -1, paused: true });
      view($(".giant")!, (v) => (v ? gtw.play() : gtw.pause()));

      /* ---------- 8. Où va EnCave : une ligne se trace d'étape en étape ---------- */
      const way = $("#way")!;
      const wayLis = $$("li", way);

      /* ---------- tout ce qui dépend du défilement ou de la taille de l'écran ----------
         split : ordinateur dont la fenêtre défile (téléphone collant, deux colonnes)
         cards : téléphone, ou cadre trop haut pour défiler : les écrans jouent à l'arrivée
         scroll : la fenêtre défile (effets liés au défilement) */
      const scrA = $(".scr-a")!;
      const scrB = $(".scr-b")!;
      const scrC = $(".scr-c")!;
      /* Ordinateur (téléphone collant) : les textes s'écrivent, vite (jamais plus d'une seconde de texte vide).
         Téléphone (cartes) : le texte est déjà complet, seule l'animation légère joue (onde de la dictée, coche d'arrivée). */
      function buildA(leger: boolean) {
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        if (leger) return tl;
        tl.from(".mic .mb", { scale: 0.6, opacity: 0, duration: 0.5 }, 0)
          .from(".v-wave i", { scaleY: 0, opacity: 0, duration: 0.5, stagger: 0.015 }, 0.1)
          .from(".say", { opacity: 0, y: 12, duration: 0.4 }, 0.2);
        typeAt(tl, $(".say .ty", scrA)!, 0.4, 1.0);
        tl.from(".made", { opacity: 0, y: 16, duration: 0.5 }, 1.5);
        return tl;
      }
      function buildB(leger: boolean) {
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        if (leger) return tl;
        const tag = $(".st-tag", scrB)!;
        tl.from($$(".card.lang", scrB), { opacity: 0, y: 14, duration: 0.4, stagger: 0.25 }, 0);
        typeAt(tl, $$(".ty", scrB)[0], 0.3, 0.6);
        typeAt(tl, $$(".ty", scrB)[1], 0.7, 0.6);
        tl.call(() => { tag.textContent = "L'IA écrit…"; }, undefined, 0.05)
          .call(() => { tag.textContent = "Traduit"; }, undefined, 1.4)
          .from(".pub", { opacity: 0, y: 14, duration: 0.5 }, 1.4);
        return tl;
      }
      function buildC(leger: boolean) {
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        const rows = $$(".ag li", scrC);
        if (!leger) {
          tl.from(rows, { opacity: 0, y: -26, duration: 0.45, stagger: 0.14 }, 0).from(".v-sum", { opacity: 0, duration: 0.5 }, 0.8);
        }
        tl.set(".pill.c", { opacity: 1 }, 0.9)
          .set(".pill.a", { opacity: 0 }, 0.9)
          .to(".pill.c", { opacity: 0, duration: 0.2 }, 1.15)
          .fromTo(".pill.a", { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out(2.2)" }, 1.2);
        return tl;
      }
      function untypeAll() {
        [$(".say .ty", scrA), ...$$(".ty", scrB).slice(0, 2)].forEach((e) => e && untype(e));
      }
      const howSec = $("#comment")!;
      const stepsEl = $$(".step");
      const textes = $(".st-tag", scrB)!;

      /* téléphone collant : le CSS (position: sticky) garde le téléphone à l'écran, le script change seulement d'écran
         quand une étape passe au milieu de la fenêtre. Aucun épinglage, aucun espaceur. */
      function howSplit(): Defaire {
        const phone = $(".how-phone .screen")!;
        const scrs = [scrA, scrB, scrC];
        const bars = $$(".prog i");
        const cartes = $$(".step .core");
        scrs.forEach((s) => phone.appendChild(s));
        howSec.classList.add("split-on");
        const tls = [buildA(false), buildB(false), buildC(false)];
        let cur = -1;
        function show(i: number) {
          if (i === cur) return;
          cur = i;
          scrs.forEach((s, k) => s.classList.toggle("cur", k === i));
          stepsEl.forEach((s, k) => s.classList.toggle("on", k === i));
          bars.forEach((p, k) => p.classList.toggle("on", k <= i));
          scrA.classList.toggle("live", i === 0);
          tls[i].restart();
        }
        /* la première séquence se joue dès que le téléphone est visible */
        const io = view($(".how-phone .stick")!, (v) => {
          if (v && cur < 0) show(0);
        }, 0.1);
        /* ScrollTrigger sert ici de simple repère : l'étape qui coupe le milieu de la fenêtre est la courante */
        const sts = stepsEl.map((el, i) =>
          ScrollTrigger.create({ trigger: el, start: "top 50%", end: "bottom 50%", onToggle: (self) => self.isActive && show(i) }),
        );
        return () => {
          io.disconnect();
          sts.forEach((t) => t.kill());
          tls.forEach((t) => t.kill());
          howSec.classList.remove("split-on");
          scrs.forEach((s, i) => {
            cartes[i].appendChild(s);
            s.classList.remove("live", "cur");
          });
          stepsEl.forEach((s) => s.classList.remove("on"));
          bars.forEach((p) => p.classList.remove("on"));
          untypeAll();
          textes.textContent = "Traduit";
          gsap.set($$(".scr *"), { clearProps: "all" });
        };
      }
      /* cartes : chaque écran joue quand on le voit */
      function howCards(): Defaire {
        const tls = [buildA(true), buildB(true), buildC(true)];
        const scrs = [scrA, scrB, scrC];
        const ios = scrs.map((s, i) =>
          view(
            s,
            (v) => {
              if (v) {
                tls[i].restart();
                if (i === 0) s.classList.add("live");
              } else if (i === 0) s.classList.remove("live");
            },
            CFG.seen,
          ),
        );
        return () => {
          ios.forEach((o) => o.disconnect());
          tls.forEach((t) => t.kill());
          scrs.forEach((s) => s.classList.remove("live"));
          untypeAll();
          textes.textContent = "Traduit";
          gsap.set($$(".scr *"), { clearProps: "all" });
        };
      }

      /* la ligne de « Où va EnCave » : positions des étapes le long de la ligne (mesurées) */
      function wayGeometry() {
        const vert = matchMedia("(max-width:899px)").matches;
        const wr = way.getBoundingClientRect();
        const c = wayLis.map((l) => {
          const r = $(".node", l)!.getBoundingClientRect();
          return vert ? r.top + r.height / 2 - wr.top : r.left + r.width / 2 - wr.left;
        });
        if (vert) way.style.setProperty("--tail", wr.height - c[c.length - 1] + "px");
        else way.style.removeProperty("--tail");
        return c.map((x) => (x - c[0]) / (c[c.length - 1] - c[0]));
      }
      function wayStart() {
        way.classList.add("armed");
        const o = { p: 0 };
        let thr = wayGeometry();
        function paint() {
          way.style.setProperty("--p", String(o.p));
          wayLis.forEach((l, i) => l.classList.toggle("on", o.p >= thr[i] - 0.004));
        }
        paint();
        const onRef = () => {
          thr = wayGeometry();
          paint();
        };
        ScrollTrigger.addEventListener("refresh", onRef);
        return {
          o,
          paint,
          stop() {
            ScrollTrigger.removeEventListener("refresh", onRef);
            way.classList.remove("armed");
            way.style.removeProperty("--p");
            way.style.removeProperty("--tail");
            wayLis.forEach((l) => l.classList.add("on"));
          },
        };
      }

      const mm = gsap.matchMedia();
      mm.add(
        {
          split: "(min-width:900px) and (max-height:1500px)",
          cards: "(max-width:899px), (min-height:1501px)",
          scroll: "(max-height:1500px)",
          wide: "(min-width:900px)",
        },
        (mctx) => {
          const c = (mctx.conditions ?? {}) as Record<string, boolean>;
          const undo: Defaire[] = [];

          undo.push(c.split ? howSplit() : howCards());
          undo.push(assistant(c.wide));

          /* Où va EnCave */
          const W = wayStart();
          undo.push(W.stop);
          if (c.scroll) {
            gsap.to(W.o, {
              p: 1,
              ease: "none",
              onUpdate: W.paint,
              scrollTrigger: { trigger: way, start: c.wide ? "top 85%" : "top 65%", end: c.wide ? "top 40%" : "bottom 75%", scrub: CFG.scrub, invalidateOnRefresh: true },
            });
          } else {
            const wio = view(
              way,
              (v, io) => {
                if (v) {
                  io.disconnect();
                  gsap.to(W.o, { p: 1, duration: CFG.trace, ease: "power1.inOut", onUpdate: W.paint });
                }
              },
              CFG.seenSm,
            );
            undo.push(() => wio.disconnect());
          }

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

            /* démo : le téléphone s'incline doucement */
            const dshell = $$(".stage .phone-shell");
            const tilt = fine || c.wide ? 1 : CFG.tiltMobile;
            gsap
              .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: stage, start: "top bottom", end: "bottom top", scrub: CFG.scrub } })
              .fromTo(dshell, { rotationY: -CFG.tiltY * tilt, rotationX: CFG.tiltX * tilt }, { rotationY: 0, rotationX: 0, duration: 1 })
              .to(dshell, { rotationY: CFG.tiltY * tilt, rotationX: -CFG.tiltX * 0.5 * tilt, duration: 1 });
            /* appel final : cercles qui respirent */
            gsap.fromTo(".final .orb", { scale: 0.7 }, { scale: 1.15, ease: "none", stagger: 0.1, scrollTrigger: { trigger: ".final", start: "top bottom", end: "bottom bottom", scrub: true } });
            gsap.to(".final blockquote", { y: -20, ease: "none", scrollTrigger: { trigger: ".final", start: "top bottom", end: "bottom bottom", scrub: true } });
          }
          return () => undo.forEach((f) => f());
        },
      );
      nettoyages.push(() => mm.revert());
    }, racine);

    /* recalcul quand les polices et les images sont arrivées */
    let vivant = true;
    document.fonts?.ready.then(() => vivant && ScrollTrigger.refresh());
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
