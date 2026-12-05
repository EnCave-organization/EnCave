import { BoutonOuvrir } from "./bouton-ouvrir";

/** La barre flottante du haut. Cinq liens (ordinateur) et le bouton « Ouvrir ma cave ». */
export function Barre() {
  return (
    <header className="nav" role="banner">
      <a className="v-mark" href="#top" aria-label="EnCave, haut de page">EnCave</a>
      <a className="lk" href="#comment">Comment ça marche</a>
      <a className="lk" href="#demo">Démo</a>
      <a className="lk" href="#vision">Où va EnCave</a>
      <a className="lk" href="#prix">Prix</a>
      <a className="lk" href="#faq">Questions</a>
      <BoutonOuvrir classe="pri sm" />
    </header>
  );
}
