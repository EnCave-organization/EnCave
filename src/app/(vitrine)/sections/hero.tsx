import Image from "next/image";
import { BoutonOuvrir } from "./bouton-ouvrir";
import { EssaiAgent } from "./essai-agent";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="100vw" preload />
      </div>
      <div className="wrap in-hero">
        <h1 data-split>Toi à la vigne, ton agent au bureau.</h1>
        <p className="sub stg">L&apos;assistant IA des caves du Valais. Tu lui parles depuis la vigne, il prépare, tu valides.</p>
        <div className="v-acts stg">
          <span className="magz"><BoutonOuvrir classe="pri lg" magnetique /></span>
        </div>
        <EssaiAgent />
      </div>
      <span className="cue" aria-hidden="true"></span>
    </section>
  );
}
