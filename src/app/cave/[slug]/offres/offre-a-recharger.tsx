"use client";
import { useEffect, useRef } from "react";
import { AlertTriangle } from "lucide-react";
import { Icone } from "@/composants/icones";

/** La même offre a été enregistrée ailleurs (autre onglet, autre personne) : rien n'est écrit, la saisie reste à l'écran. */
export function OffreARecharger({ adresse }: { adresse: string }) {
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
        <b>Pas enregistré</b>
        Cette offre a été modifiée entre-temps, dans un autre onglet ou par quelqu&apos;un d&apos;autre. Note ce que tu viens de changer
        ici, puis recharge-la : tu repartiras de la dernière version.
      </span>
      <span className="acts">
        {/* Un vrai chargement, pas une navigation : la fiche repart de ce qui est en base. */}
        <a className="ec-btn ec-btn--sm" href={adresse}>
          Recharger l&apos;offre
        </a>
      </span>
    </div>
  );
}
