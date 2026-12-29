import Link from "next/link";
import { lienOuvrirCave } from "../liens";

/** La dernière action : ouvrir sa cave, seul. */
export function AppelFinal() {
  return (
    <section className="sec final" id="ouvrir">
      <div className="wrap">
        <h2 data-split>Demain, tu retournes à la vigne.</h2>
        <p className="lead rv">Ce soir, tu prépares ta cave. Sans carte.</p>
        <p className="v-acts rv"><Link className="btn inv lg" href={lienOuvrirCave()}>Préparer ma cave</Link></p>
      </div>
    </section>
  );
}
