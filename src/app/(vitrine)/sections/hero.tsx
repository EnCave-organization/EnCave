import Image from "next/image";
import Link from "next/link";
import { LIEN_FILM_DEMO } from "../liens";
import { Icone } from "./icones";
import { ALERTE_DEMO, OFFRE_DEMO } from "./demo";
import { BoutonOuvrir } from "./bouton-ouvrir";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="100vw" preload />
      </div>
      <div className="wrap in-hero">
        <h1 data-split>Vos dégustations se réservent pendant que vous êtes à la vigne.</h1>
        <p className="sub stg">EnCave prend les réservations de votre cave en ligne, même le dimanche soir. Il compte les places, et vous savez qui vient.</p>
        <div className="v-acts stg">
          <span className="magz"><BoutonOuvrir classe="pri lg" magnetique /></span>
          <Link className="tlink" href={LIEN_FILM_DEMO}>Voir le film, 1 minute</Link>
        </div>
        <div className="recu stg" role="img" aria-label={`Exemple : dimanche à 20 h 47, ${ALERTE_DEMO.nom} réserve une dégustation pour samedi à 15 h, ${OFFRE_DEMO.personnes} personnes. Il reste 4 places.`}>
          <div aria-hidden="true">
            <p className="quand">Réservé en ligne, dimanche à 20 h 47</p>
            <p className="qui">{ALERTE_DEMO.nom} vient samedi à 15 h</p>
            <p className="quoi">{OFFRE_DEMO.titre}</p>
            <p className="reste"><span className="pill a"><Icone nom="check" />{OFFRE_DEMO.personnes} personnes</span>Il reste 4 places</p>
          </div>
        </div>
      </div>
      <span className="cue" aria-hidden="true"></span>
    </section>
  );
}
