import Link from "next/link";
import { LIEN_CONDITIONS, LIEN_CONFIDENTIALITE, LIEN_CONNEXION, lienContact } from "../liens";
import { Logo } from "@/composants/logo";

export function Pied() {
  const contact = lienContact();
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="row">
          <div><a className="v-mark" href="#top"><Logo complet /></a><p>Les réservations des caves valaisannes. Fully, Valais.</p></div>
          <nav aria-label="Pied de page">
            <a className="ul" href="#fonctions">Ce que fait EnCave</a>
            <a className="ul" href="#demo">Démo</a>
            <a className="ul" href="#comment">Comment ça marche</a>
            <a className="ul" href="#prix">Prix</a>
            <a className="ul" href="#faq">Questions</a>
            <a className="ul" href="#vision">Où va EnCave</a>
            {contact && <a className="ul" href={contact}>Parler à Sam</a>}
            <Link className="ul" href={LIEN_CONNEXION}>Déjà client ? Se connecter</Link>
          </nav>
        </div>
        <div className="fine">
          <p>© 2026 EnCave, Fully.</p>
          <nav aria-label="Informations légales">
            <Link className="ul" href={LIEN_CONDITIONS}>Conditions d&apos;utilisation</Link>
            <Link className="ul" href={LIEN_CONFIDENTIALITE}>Confidentialité</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
