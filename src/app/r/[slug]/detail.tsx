import type { OffreModule } from "@/db/en-ligne";
import type { Langue } from "@/domaine/offres/choix";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { Lieu } from "./commun";

const textes = {
  fr: ["Voir le détail de la visite", "Langues de la visite", "Langues de réservation"],
  de: ["Details zum Besuch anzeigen", "Sprachen der Führung", "Buchungssprachen"],
  en: ["View visit details", "Tour languages", "Booking languages"],
};

export function DetailVisite({ offre, langue, langues, age }: {
  offre: OffreModule & { languesParlees?: Langue[] };
  langue: Langue;
  langues: Langue[];
  age: number;
}) {
  const T = TEXTES_MODULE[langue];
  const [titre, visite, reservation] = textes[langue];
  const noms = new Intl.DisplayNames([langue], { type: "language" });
  const parlees = offre.languesParlees?.length ? offre.languesParlees : null;
  return (
    <details className="mod-detail">
      <summary>{titre}</summary>
      {offre.description && <p lang={offre.enFrancais ? "fr" : undefined}>{offre.description}</p>}
      <p><Lieu visite={offre} mention={T.enFrancais} /></p>
      <p>{parlees ? visite : reservation} · {(parlees ?? langues).map(l => noms.of(l)).join(", ")}</p>
      <p>{offre.modePrix === "sur_devis" ? T.devisTexte : T.annulation(offre.annulationGratuiteHeures)} {T.age(age)}</p>
    </details>
  );
}
