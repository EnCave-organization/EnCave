"use client";

import { TEXTES_MODULE } from "@/domaine/module/textes";
import { LANGUES } from "@/domaine/offres/choix";
import { signaler } from "@/lib/erreurs/navigateur";
import { useContext, useEffect } from "react";
import { Memoire } from "../memoire-visiteur";

export default function ErreurVisiteur({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => void signaler(error), [error]);
  const memoire = useContext(Memoire);
  const choix = typeof window === "undefined" ? [] : [new URLSearchParams(window.location.search).get("lang"), memoire?.langue, ...navigator.languages];
  const langue = choix.map((l) => LANGUES.find((code) => code === l?.slice(0, 2).toLowerCase())).find(Boolean) ?? "fr";
  const T = TEXTES_MODULE[langue];
  return (
    <main className="visiteur" lang={langue}>
      <div className="visiteur-carte" role="alert">
        <h1 className="title-page">{T.erreurPage}</h1>
        <button type="button" className="ec-btn ec-btn--primary visiteur-bouton" style={memoire?.bouton} onClick={() => retry()}>
          {T.reessayer}
        </button>
      </div>
    </main>
  );
}
