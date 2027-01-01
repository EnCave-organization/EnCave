"use client";
/**
 * Un envoi resté sans réponse : le réseau a coupé, EnCave vient d'être mis à jour, la session est finie, ou le serveur a échoué.
 * L'écran reste, avec ce que la cave a écrit, au lieu de « Cet écran n'a pas pu s'afficher ».
 */
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { SESSION_FINIE } from "@/domaine/connexion/choix";
import { Icone } from "./icones";

/** Un objet neuf à chaque échec : le bandeau revient sous les yeux, même deux fois de suite. */
export type Coupure = { cause: "reseau" | "maj" | "session" | "panne" };

/** Le serveur a refusé avant d'écrire : rien n'est arrivé, contrairement à une coupure. */
export const sessionFinie = (e: unknown) => e instanceof Error && "digest" in e && e.digest === SESSION_FINIE;

/** L'envoi d'avant a pu arriver sans réponse : c'est peut-être lui qui a changé la fiche. */
export const peutEtreArrive = (avant: { coupure?: Coupure; apresCoupure?: boolean }) => !!avant.apresCoupure || (!!avant.coupure && avant.coupure.cause !== "session");

/** Pourquoi l'envoi n'a pas eu de réponse. Un envoi réussi redirige, et la redirection arrive comme une erreur : elle repart. */
export function lireCoupure(e: unknown): Coupure {
  unstable_rethrow(e);
  if (unstable_isUnrecognizedActionError(e)) return { cause: "maj" };
  if (sessionFinie(e)) return { cause: "session" };
  return { cause: e instanceof TypeError ? "reseau" : "panne" };
}

const TITRES: Record<Coupure["cause"], string> = {
  // Sans réponse, l'envoi est peut-être arrivé : on ne dit pas « pas enregistré ».
  reseau: "Le réseau a coupé : ce n'est pas confirmé.",
  maj: "EnCave vient d'être mis à jour.",
  session: "Ta connexion a expiré : cet envoi n'est pas passé.",
  panne: "Un problème est survenu de notre côté.",
};

/** `geste` : un simple bouton, rien d'écrit à garder. Le refaire pourrait le défaire : on regarde d'abord où il en est. */
function suite(cause: Coupure["cause"], geste?: boolean): string {
  if (geste) return "Recharge la page pour voir si c'est passé.";
  if (cause === "maj") return "Note ce que tu as écrit, puis recharge la page pour l'envoyer.";
  if (cause === "session") return "Ce que tu as écrit reste ici. Reconnecte-toi dans l'onglet qui s'ouvre, puis reviens ici et envoie encore.";
  return `Ce que tu as écrit reste ici. Réessaie ${cause === "reseau" ? "quand le réseau revient" : "dans un instant"} : rien ne sera enregistré deux fois.`;
}

/** Dans un autre onglet : celui-ci garde la saisie. */
export function SeReconnecter() {
  return <a className="ec-btn ec-btn--sm" href="/connexion" target="_blank" rel="noreferrer">Se reconnecter</a>;
}

export function BandeauCoupure({ coupure, geste }: { coupure: Coupure; geste?: boolean }) {
  const bandeau = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Avec accolades : Chrome rend une promesse, que React prendrait pour un nettoyage.
    bandeau.current?.scrollIntoView?.({ block: "center" });
  }, [coupure]);
  return (
    <div className="banner banner--attention" role="alert" ref={bandeau}>
      <Icone icone={AlertTriangle} />
      <span className="t">
        <b>{TITRES[coupure.cause]}</b>{" "}
        {suite(coupure.cause, geste)}
      </span>
      {coupure.cause === "session" && (
        <span className="acts">
          <SeReconnecter />
        </span>
      )}
      {(geste || coupure.cause === "maj") && (
        <span className="acts">
          <button type="button" className="ec-btn ec-btn--sm" onClick={() => window.location.reload()}>
            Recharger la page
          </button>
        </span>
      )}
    </div>
  );
}

type Props = Omit<ComponentProps<"form">, "action" | "onReset"> & {
  /** Rend `true` pour garder la saisie : l'action a refusé, et l'écran dit pourquoi. */
  action: (fd: FormData) => void | Promise<void | boolean>;
  geste?: boolean;
  /** Le bandeau dans le formulaire, quand le formulaire est lui-même la carte. Sinon, juste au-dessus. */
  dedans?: boolean;
};

/** Un formulaire dont l'action redirige : sans réponse, il garde la saisie et le dit. L'action doit supporter d'être envoyée deux fois. */
export function FormulaireGarde({ action, geste, dedans, children, ...form }: Props) {
  const [coupure, setCoupure] = useState<Coupure | null>(null);
  const garder = useRef(false);
  const bandeau = coupure && <BandeauCoupure coupure={coupure} geste={geste} />;
  return (
    <>
      {!dedans && bandeau}
      <form
        {...form}
        action={async (fd) => {
          garder.current = false;
          try {
            garder.current = (await action(fd)) === true;
            setCoupure(null);
          } catch (e) {
            const c = lireCoupure(e);
            garder.current = true;
            setCoupure(c);
          }
        }}
        // React vide le formulaire après l'envoi : pas quand rien n'est confirmé.
        onReset={(e) => {
          if (garder.current) e.preventDefault();
        }}
      >
        {dedans && bandeau}
        {children}
      </form>
    </>
  );
}
