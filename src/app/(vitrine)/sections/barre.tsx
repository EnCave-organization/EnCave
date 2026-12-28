import Link from "next/link";
import { LIEN_CONNEXION, lienOuvrirCave } from "../liens";
import { Icone } from "./icones";
import { Logo } from "@/composants/logo";

/** La barre flottante du haut. Cinq liens (ordinateur), « Se connecter » (toujours visible) et le bouton « Essayer ». */
export function Barre() {
  return (
    <header className="nav" role="banner">
      <a className="v-mark" href="#top" aria-label="EnCave, haut de page"><Logo /></a>
      <a className="lk" href="#fonctions">Ce qu&apos;il fait</a>
      <a className="lk" href="#demarrer">Démarrer</a>
      <a className="lk" href="#prix">Prix</a>
      <a className="lk" href="#faq">Questions</a>
      <Link className="co" href={LIEN_CONNEXION}>Se connecter</Link>
      <Link className="btn pri sm" href={lienOuvrirCave()}>Essayer<span className="bub"><Icone nom="arrow" /></span></Link>
    </header>
  );
}
