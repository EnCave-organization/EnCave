import type { OffreModule } from "@/db/en-ligne";
import type { Langue } from "@/domaine/offres/choix";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { Lieu } from "./commun";

const textes = {
  fr: "Voir le détail de la visite",
  de: "Details zum Besuch anzeigen",
  en: "View visit details",
};

export function DetailVisite({ offre, langue, age }: {
  offre: OffreModule;
  langue: Langue;
  age: number;
}) {
  const T = TEXTES_MODULE[langue];
  return (
    <details className="mod-detail">
      <summary>{textes[langue]}</summary>
      {offre.description && <p lang={offre.enFrancais ? "fr" : undefined}>{offre.description}</p>}
      <p><Lieu visite={offre} mention={T.enFrancais} /></p>
      <p>{offre.modePrix === "sur_devis" ? T.devisTexte : T.annulation(offre.annulationGratuiteHeures)} {T.age(age)}</p>
    </details>
  );
}
