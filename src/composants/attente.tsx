"use client";
/**
 * L'attente d'un nouvel écran (D-055, D-056) : le loader suit le lien que l'on vient de toucher,
 * jamais un fichier `loading.tsx`. Il n'apparaît qu'après 300 ms (CSS `.attente-page`).
 * Un formulaire envoyé montre le loader en filigrane (`AttenteEnvoi`).
 */
import Link, { useLinkStatus } from "next/link";
import { createPortal, useFormStatus } from "react-dom";
import { useEffect, type ComponentProps } from "react";
import { Loader } from "./loader";

/**
 * Rendu dans `body` : un lien ou un menu placé dans une ligne de liste (`z-index`, `transform`)
 * enfermerait sinon le loader sous les lignes suivantes.
 */
function AttentePage() {
  return createPortal(
    <span className="attente-page">
      <Loader />
    </span>,
    document.body,
  );
}

function AttenteLien() {
  const { pending } = useLinkStatus();
  return pending ? <AttentePage /> : null;
}

/** Un lien de l'application : montre le loader si l'écran suivant tarde. */
export function Lien({ children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props}>
      {children}
      <AttenteLien />
    </Link>
  );
}

/**
 * Le loader en filigrane : une action qui n'est pas une navigation (enregistrer, lire un message par l'IA,
 * traduire). Retour de Sam (4.12.2026) : la page reste visible derrière un voile, inactive, avec le nom
 * EnCave qui s'écrit au centre. Le voile prend les clics tout de suite ; il ne se voit qu'après un instant
 * (`.ec-voile`), pour ne pas clignoter sur une action rapide.
 */
function Voile({ texte }: { texte?: string }) {
  useEffect(() => {
    // Toute la page passe en inert (back-office, page visiteur, connexion), sauf le voile.
    // Le focus revient où il était à la fin de l'envoi.
    const focus = document.activeElement as HTMLElement | null;
    const figes = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && !el.classList.contains("ec-voile") && !el.hasAttribute("inert"),
    );
    for (const el of figes) {
      el.setAttribute("inert", "");
      el.setAttribute("aria-busy", "true");
    }
    return () => {
      for (const el of figes) {
        el.removeAttribute("inert");
        el.removeAttribute("aria-busy");
      }
      if (focus?.isConnected) focus.focus({ preventScroll: true });
    };
  }, []);
  return createPortal(
    <span className="ec-voile">
      <Loader taille="lg" texte={texte} />
    </span>,
    document.body,
  );
}

/** À placer dans un formulaire : pendant l'envoi, le loader en filigrane ; `texte` dit ce que fait l'IA. */
export function AttenteEnvoi({ texte }: { texte?: string }) {
  const { pending } = useFormStatus();
  return pending ? <Voile texte={texte} /> : null;
}
