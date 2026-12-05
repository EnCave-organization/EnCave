import Image from "next/image";
import Link from "next/link";
import { phraseOffreFondatrice } from "@/lib/offre-commerciale";
import { LIEN_CONNEXION, LIEN_FILM_DEMO } from "../liens";
import { BoutonOuvrir } from "./bouton-ouvrir";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="100vw" preload />
      </div>
      <div className="wrap in-hero">
        <h1 data-split>Vos dégustations se remplissent pendant que vous êtes à la vigne.</h1>
        <p className="sub stg">EnCave prend les réservations de votre cave valaisanne, pour les dégustations, les visites et les événements, et répond à vos visiteurs en français, en allemand et en anglais.</p>
        <div className="v-acts stg">
          <span className="magz"><BoutonOuvrir classe="pri lg" magnetique /></span>
          <Link className="tlink" href={LIEN_FILM_DEMO}>Voir une démo</Link>
        </div>
        <p className="assure stg">Sans commission, sans engagement.</p>
        <p className="founders stg">{phraseOffreFondatrice()}</p>
        <p className="dejaclient stg"><Link href={LIEN_CONNEXION}>Déjà client ? Se connecter</Link></p>
      </div>
      <span className="cue" aria-hidden="true"></span>
    </section>
  );
}
