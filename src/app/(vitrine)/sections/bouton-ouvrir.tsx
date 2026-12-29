import Link from "next/link";
import { lienOuvrirCave } from "../liens";
import { Icone } from "./icones";

/** « Essayer gratuitement » : toujours l'inscription (liens.ts), seule la forme change. */
export function BoutonOuvrir({ classe }: { classe: string }) {
  return (
    <Link className={`btn ${classe}`} href={lienOuvrirCave()}>
      Essayer gratuitement
      <span className="bub">
        <Icone nom="arrow" />
      </span>
    </Link>
  );
}
