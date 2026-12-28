import Image from "next/image";
import Link from "next/link";
import { LIEN_FILM_DEMO } from "../liens";
import { BoutonOuvrir } from "./bouton-ouvrir";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="100vw" preload />
      </div>
      <div className="wrap in-hero">
        <h1 data-split>Le système de réservation des caves du Valais.</h1>
        <p className="sub stg">Vos visiteurs réservent leur dégustation directement sur votre site. L&apos;IA traduit vos offres et prépare vos réponses, et vous passez moins de temps au bureau.</p>
        <div className="v-acts stg">
          <span className="magz"><BoutonOuvrir classe="pri lg" magnetique /></span>
          <Link className="tlink" href={LIEN_FILM_DEMO}>Voir une démo</Link>
        </div>
      </div>
      <span className="cue" aria-hidden="true"></span>
    </section>
  );
}
