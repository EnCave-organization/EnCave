import Link from "next/link";
import { lienOuvrirCave } from "../liens";
import { Icone } from "./icones";

/** « Essayer gratuitement » : toujours l'inscription (liens.ts), seule la forme change. */
export function BoutonOuvrir({ classe, magnetique }: { classe: string; magnetique?: boolean }) {
  return (
    <Link className={`btn ${classe}`} href={lienOuvrirCave()} data-mag={magnetique ? "" : undefined}>
      Essayer gratuitement
      <span className="bub">
        <Icone nom="arrow" />
      </span>
    </Link>
  );
}
