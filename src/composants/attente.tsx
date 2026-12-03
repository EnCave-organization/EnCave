"use client";
/**
 * L'attente d'un nouvel écran (D-055, D-056) : le loader suit le lien ou le formulaire
 * que l'on vient de toucher, jamais un fichier `loading.tsx`. Il n'apparaît qu'après
 * 300 ms (CSS `.attente-page`) : en dessous, rien ne s'affiche.
 */
import Link, { useLinkStatus } from "next/link";
import { createPortal, useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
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

/** À placer dans un formulaire dont l'action change d'écran (dupliquer, archiver…). */
export function AttenteEnvoi() {
  const { pending } = useFormStatus();
  return pending ? <AttentePage /> : null;
}
