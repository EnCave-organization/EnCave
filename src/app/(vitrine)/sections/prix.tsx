import { FORMULES, PLACES_FONDATRICES_TOTAL, placesFondatricesRestantes, prixFondateur } from "@/lib/offre-commerciale";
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
          <p className="lead rv">L&apos;argent des réservations arrive sur le compte de votre cave, par Stripe. EnCave ne prend aucune commission.</p>
        </div>

        <InterrupteurPrix formules={formules} placesRestantes={placesFondatricesRestantes()} />

        <p className="found rv">Les {PLACES_FONDATRICES_TOTAL} premières caves ne paient rien pendant le pilote, puis la moitié du prix à vie, soit {moities[0]}, {moities[1]} ou {moities[2]} CHF par mois. Les suivantes ont 30 jours d&apos;essai, sans carte.</p>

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
