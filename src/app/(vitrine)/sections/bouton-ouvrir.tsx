import Link from "next/link";
import { Icone } from "./icones";

/**
 * Le bouton « Être rappelé par Sam » : il mène au formulaire de l'accueil, aussi depuis /demo.
 */
export function BoutonOuvrir({ classe, magnetique }: { classe: string; magnetique?: boolean }) {
  return (
    <Link className={`btn ${classe}`} href="/#rappel" data-mag={magnetique ? "" : undefined}>
      Être rappelé par Sam
      <span className="bub">
        <Icone nom="arrow" />
      </span>
    </Link>
  );
}
