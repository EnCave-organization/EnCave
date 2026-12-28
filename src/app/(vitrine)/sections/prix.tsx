import { ESSAI_JOURS, FORMULES, placesFondatricesRestantes, prixFondateur } from "@/lib/offre-commerciale";
import { BoutonOuvrir } from "./bouton-ouvrir";

const CAVE = ["L'agent à qui tu parles : il cherche, prépare les réservations et rédige tes réponses", "La réservation en ligne, par lien, QR code ou sur ton site", "La confirmation et le rappel à tes visiteurs", "Tes offres en allemand et en anglais", "Ton agenda Google ou Outlook relié", "Autant de comptes que tu veux"];
const ESSENTIEL = ["La réservation en ligne, par lien, QR code ou sur ton site", "Le carnet unique et la liste du jour", "La confirmation et le rappel à tes visiteurs", "Tes offres en allemand et en anglais", "Ton agenda Google ou Outlook relié", "Deux comptes"];

export function Prix() {
  const cartes = [
    { f: FORMULES[1], pour: "Avec l'agent qui fait le bureau.", points: CAVE },
    { f: FORMULES[0], pour: "Le carnet et la réservation, sans l'agent.", points: ESSENTIEL },
  ];
  const places = placesFondatricesRestantes();
  return (
    <section className="sec bright" id="prix">
      <div className="wrap">
        <h2 data-split>Un prix par mois, aucune commission.</h2>
        <p className="lead rv">{ESSAI_JOURS} jours gratuits, sans carte. Rien n&apos;est facturé sans ton accord, et tu arrêtes d&apos;un mois à l&apos;autre.</p>
        <div className="plans duo">
          {cartes.map(({ f, pour, points }) => (
            <article key={f.id} className="plan"><div className="shell"><div className="core">
              <div><h3 className="pn">{f.nom}</h3><p className="v-who">{pour}</p></div>
              <div>
                <div className="price"><span className="v"><span className="fixe">{f.prix}</span></span><span className="u">CHF par mois</span></div>
                <p className="was2">{places} premières caves&nbsp;: {prixFondateur(f.prix)} CHF, à vie.</p>
              </div>
              <ul className="feat">{points.map((c) => <li key={c}>{c}</li>)}</ul>
            </div></div></article>
          ))}
        </div>
        <div className="prix-suite rv">
          <BoutonOuvrir classe="pri lg" />
          <p>Les {places} premières caves ont aussi trois mois gratuits au lieu de {ESSAI_JOURS} jours. Elles gardent la moitié du prix tant qu&apos;elles continuent.</p>
        </div>
      </div>
    </section>
  );
}
