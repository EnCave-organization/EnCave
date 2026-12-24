import { phraseEssai } from "@/lib/offre-commerciale";
import { offreFondatrice } from "../offre-vitrine";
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
          <p className="note">{offreFondatrice()} {phraseEssai()}</p>
        </div>
      </div>
    </section>
  );
}
