import Link from "next/link";
import { LIEN_CONNEXION } from "../liens";
import { Icone } from "./icones";
import { Logo } from "@/composants/logo";

/** La barre flottante du haut. Cinq liens (ordinateur), « Se connecter » (toujours visible) et le bouton « Ouvrir ma cave ». */
export function Barre() {
  return (
    <header className="nav" role="banner">
      <a className="v-mark" href="#top" aria-label="EnCave, haut de page"><Logo /></a>
      <a className="lk" href="#fonctions">Ce que fait EnCave</a>
      <a className="lk" href="#demarrer">Comment démarrer</a>
      <a className="lk" href="#prix">Prix</a>
      <a className="lk" href="#faq">Questions</a>
      <Link className="co" href={LIEN_CONNEXION}>Se connecter</Link>
      <a className="btn pri sm" href="#rappel">Être rappelé<span className="bub"><Icone nom="arrow" /></span></a>
    </header>
  );
}
