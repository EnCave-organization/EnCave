import Link from "next/link";
import { LIEN_CONNEXION, lienContact } from "../liens";

export function Pied() {
  const contact = lienContact();
  return (
    <footer id="contact">
      <div className="wrap">
        <div className="row">
          <div><a className="v-mark" href="#top">EnCave</a><p>Les réservations des caves valaisannes. Fully, Valais.</p></div>
          <nav aria-label="Pied de page">
            <a className="ul" href="#comment">Comment ça marche</a>
            <a className="ul" href="#demo">Démo</a>
            <a className="ul" href="#vision">Où va EnCave</a>
            <a className="ul" href="#prix">Prix</a>
            <a className="ul" href="#faq">Questions</a>
            {contact && <a className="ul" href={contact}>Parler à Sam</a>}
            <Link className="ul" href={LIEN_CONNEXION}>Déjà client ? Se connecter</Link>
          </nav>
        </div>
        <p className="fine">© 2026 EnCave, Fully.</p>
      </div>
    </footer>
  );
}
