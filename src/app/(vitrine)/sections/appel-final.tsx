import { PLACES_FONDATRICES_TOTAL } from "@/lib/offre-commerciale";
import { BoutonOuvrir } from "./bouton-ouvrir";

export function AppelFinal() {
  return (
    <section className="sec final" id="ouvrir">
      <span className="orb" aria-hidden="true"></span><span className="orb o2" aria-hidden="true"></span>
      <div className="wrap">
        <h2 data-split>Ouvrez votre cave aux réservations.</h2>
        <blockquote className="rv">Toi à la vigne, tes agents au bureau.</blockquote>
        <div className="v-acts rv">
          <span className="magz"><BoutonOuvrir classe="inv lg" magnetique /></span>
          <p className="note">30 jours d&apos;essai, sans carte. Les {PLACES_FONDATRICES_TOTAL} premières caves ne paient rien pendant le pilote.</p>
        </div>
      </div>
    </section>
  );
}
