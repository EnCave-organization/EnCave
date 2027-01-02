import Link from "next/link";
import { LIEN_CONNEXION } from "../liens";
import { Logo } from "@/composants/logo";

/** La barre flottante du haut. Quatre ancres (ordinateur), « Se connecter » (toujours visible) et « Essayer », qui mène à l'offre. */
export function Barre() {
  return (
    <header className="nav" role="banner">
      <a className="v-mark" href="#top" aria-label="EnCave, haut de page"><Logo /></a>
      <a className="lk" href="#ia">L’IA</a>
      <a className="lk" href="#carnet">Le carnet</a>
      <a className="lk" href="#prix">Prix</a>
      <a className="lk" href="#questions">Questions</a>
      <Link className="co" href={LIEN_CONNEXION}>Se connecter</Link>
      <a className="btn pri" href="#prix">Essayer</a>
    </header>
  );
}
