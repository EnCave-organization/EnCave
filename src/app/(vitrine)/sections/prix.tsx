import { ESSAI_JOURS, FORMULES, placesFondatricesRestantes, prixFondateur } from "@/lib/offre-commerciale";
import { BoutonOuvrir } from "./bouton-ouvrir";

const ESSENTIEL = ["La réservation sur votre site, par lien et par QR code", "Vos offres traduites en allemand et en anglais", "Le carnet unique et la liste du jour", "Votre agenda Google ou Outlook relié", "Deux comptes"];
const CAVE = ["Tout ce qu'il y a dans Essentiel", "L'IA prépare vos réponses aux messages", "Autant de comptes que vous voulez"];

export function Prix() {
  const cartes = [
    { f: FORMULES[0], pour: "Vos visiteurs réservent seuls.", points: ESSENTIEL },
    { f: FORMULES[1], pour: "Et l'IA prépare vos réponses.", points: CAVE },
  ];
  return (
    <section className="sec bright" id="prix">
      <div className="wrap">
        <h2 data-split>Un forfait par mois, sans commission.</h2>
        <p className="lead rv">Les {placesFondatricesRestantes()} premières caves commencent par trois mois gratuits, puis paient la moitié du prix, à vie, tant qu&apos;elles continuent.</p>
        <div className="plans duo">
          {cartes.map(({ f, pour, points }) => (
            <article key={f.id} className="plan"><div className="shell"><div className="core">
              <div><h3 className="pn">{f.nom}</h3><p className="v-who">{pour}</p></div>
              <div>
                <div className="price"><span className="v"><span className="fixe">{prixFondateur(f.prix)}</span></span><span className="u">CHF par mois</span></div>
                <p className="was2">Prix des {placesFondatricesRestantes()} premières caves, après trois mois gratuits. Les suivantes : {f.prix} CHF.</p>
              </div>
              <ul className="feat">{points.map((c) => <li key={c}>{c}</li>)}</ul>
            </div></div></article>
          ))}
        </div>
        <div className="prix-suite rv">
          <BoutonOuvrir classe="pri lg" />
          <p>Dès la {placesFondatricesRestantes() + 1}<sup>e</sup> cave&nbsp;: {ESSAI_JOURS} jours d&apos;essai, puis {FORMULES[0].prix} ou {FORMULES[1].prix} CHF par mois. Pas de carte à donner, et vous arrêtez d&apos;un mois à l&apos;autre. Petite cave, ou un cas à part&nbsp;? On trouve une formule pour vous. Une formule Domaine, avec la diffusion sur les portails du tourisme, viendra plus tard.</p>
        </div>
      </div>
    </section>
  );
}
