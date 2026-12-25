import type { OffreModule } from "@/db/en-ligne";
import type { Langue } from "@/domaine/offres/choix";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { LIBELLES } from "@/domaine/notifications/textes";
import { InfosPratiques, Lieu } from "./commun";

const textes = {
  fr: "Voir le détail de la visite",
  de: "Details zum Besuch anzeigen",
  en: "View visit details",
};

export function DetailVisite({ offre, langue, age, demonstration = false }: {
  offre: OffreModule;
  langue: Langue;
  age: number;
  /** Une démonstration n'écrit à personne : elle n'annonce pas de proposition par e-mail. */
  demonstration?: boolean;
}) {
  const T = TEXTES_MODULE[langue];
  return (
    <details className="mod-detail">
      <summary>{textes[langue]}</summary>
      {offre.description && <p lang={offre.enFrancais ? "fr" : undefined}>{offre.description}</p>}
      <p><Lieu visite={offre} mention={T.enFrancais} /></p>
      {offre.infosPratiques && (
        <div className="mod-infos">
          <b>{LIBELLES[langue].infos}</b>
          <InfosPratiques texte={offre.infosPratiques} langue={langue} />
        </div>
      )}
      <p>{offre.modePrix === "sur_devis" ? (demonstration ? T.demoSansEmail : T.devisTexte) : T.annulation(offre.annulationGratuiteHeures)} {T.age(age)}</p>
    </details>
  );
}
