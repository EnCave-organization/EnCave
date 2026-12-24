import { FORMULES, phraseEssai, phraseOffreFondatrice, placesFondatricesRestantes, prixFondateur } from "@/lib/offre-commerciale";
import { InterrupteurPrix } from "../interrupteur-prix";
import { lienContact } from "../liens";
import { Icone } from "./icones";

export function Prix() {
  const formules = FORMULES.map((f) => ({ ...f, prixFondateur: prixFondateur(f.prix) }));
  const moities = formules.map((f) => f.prixFondateur);
  const contact = lienContact();
  return (
    <section className="sec bright" id="prix">
      <div className="wrap">
        <div>
          <h2 data-split>Un forfait par mois et par cave.</h2>
          <p className="lead rv">EnCave ne prend aucune commission. Vous pouvez encaisser sur place. Le paiement en ligne est encore en mode test. Vous pourrez accepter la carte après validation de votre cave par Stripe. Stripe valide TWINT séparément, cave par cave.</p>
        </div>

        <InterrupteurPrix formules={formules} placesRestantes={placesFondatricesRestantes()} />

        <p className="found rv">{phraseOffreFondatrice()} Moitié prix, c&apos;est {moities[0]}, {moities[1]} ou {moities[2]} CHF par mois. {phraseEssai()}</p>

        {contact && (
          <div className="v-small rv">
            <div className="shell"><div className="core">
              <p>Vous êtes seul dans une petite cave, ou vous ne vous y retrouvez pas&nbsp;? On a quelque chose pour vous.</p>
              <a className="btn pri" href={contact}>Parler à Sam<span className="bub"><Icone nom="arrow" /></span></a>
            </div></div>
          </div>
        )}
      </div>
    </section>
  );
}
