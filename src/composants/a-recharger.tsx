"use client";
import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Icone } from "./icones";

/**
 * La même fiche a été enregistrée ailleurs (autre onglet, autre personne) : rien n'est écrit, la saisie reste à l'écran.
 * `apresCoupure` : un envoi d'avant est resté sans réponse, c'est peut-être lui qui a changé la fiche.
 */
export function ARecharger({ adresse, bouton, apresCoupure, titre = "Pas enregistré", surClic, children }: { adresse: string; bouton: string; apresCoupure?: boolean; titre?: string; surClic?: () => void; children: React.ReactNode }) {
  const bandeau = useRef<HTMLDivElement>(null);
  // La fiche est longue : sans ça, le bouton touché semblerait ne rien faire.
  // Accolades nécessaires : scrollIntoView rend une promesse dans les navigateurs récents, React la prendrait pour un nettoyage.
  useEffect(() => {
    bandeau.current?.scrollIntoView?.({ block: "center" });
  }, []);
  return (
    <div className="banner banner--attention" role="alert" ref={bandeau}>
      <Icone icone={AlertTriangle} />
      <span className="t">
        <b>{apresCoupure ? "Peut-être déjà enregistré" : titre}</b>
        {apresCoupure ? "Ton premier envoi est peut-être arrivé avant la coupure. Note ce que tu as changé depuis, puis recharge pour vérifier." : children}
      </span>
      <span className="acts">
        {/* Un vrai chargement, pas une navigation : la fiche repart de ce qui est en base. */}
        <a className="ec-btn ec-btn--sm" href={adresse} onClick={surClic}>
          {bouton}
        </a>
      </span>
    </div>
  );
}
