import Image from "next/image";
import { PLACES_FONDATRICES_TOTAL, placesFondatricesRestantes } from "@/lib/offre-commerciale";
import { BoutonOuvrir } from "./bouton-ouvrir";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-1600.webp" alt="" width={1600} height={1198} sizes="100vw" quality={70} preload />
      </div>
      <div className="wrap in-hero">
        <h1 data-split>Vos dégustations se remplissent pendant que vous êtes à la vigne.</h1>
        <p className="sub stg">EnCave prend les réservations de votre cave, pour les dégustations, les visites et les événements, et répond à vos visiteurs en français, en allemand et en anglais.</p>
        <div className="v-acts stg">
          <span className="magz"><BoutonOuvrir classe="pri lg" magnetique /></span>
          <a className="tlink" href="#demo">Voir une démo</a>
        </div>
        <p className="founders stg">{PLACES_FONDATRICES_TOTAL} places fondatrices. C&apos;est gratuit pendant le pilote, puis moitié prix à vie. Il en reste {placesFondatricesRestantes()}.</p>
      </div>
      <span className="cue" aria-hidden="true"></span>
    </section>
  );
}
