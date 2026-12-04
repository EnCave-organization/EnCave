import Link from "next/link";
import { LIEN_OUVRIR_CAVE } from "../liens";
import { Icone } from "./icones";

/** Le bouton « Ouvrir ma cave » : toujours la même adresse (liens.ts), seule la forme change. */
export function BoutonOuvrir({ classe, magnetique }: { classe: string; magnetique?: boolean }) {
  return (
    <Link className={`btn ${classe}`} href={LIEN_OUVRIR_CAVE} data-mag={magnetique ? "" : undefined}>
      Ouvrir ma cave
      <span className="bub">
        <Icone nom="arrow" />
      </span>
    </Link>
  );
}
