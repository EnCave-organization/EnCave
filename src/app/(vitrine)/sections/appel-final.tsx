import { BoutonOuvrir } from "./bouton-ouvrir";
import { ESSAI_JOURS } from "@/lib/offre-commerciale";

/** La même action qu'en haut : ouvrir sa cave, seul. */
export function AppelFinal() {
  return (
    <section className="sec final" id="ouvrir">
      <span className="orb" aria-hidden="true"></span>
      <div className="wrap">
        <h2 data-split>Demain, tu retournes à la vigne.</h2>
        <p className="lead rv">{ESSAI_JOURS} jours gratuits, sans carte. Tu arrêtes quand tu veux.</p>
        <div className="v-acts rv"><BoutonOuvrir classe="inv lg" /></div>
      </div>
    </section>
  );
}
