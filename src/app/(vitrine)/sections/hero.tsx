import Image from "next/image";
import { ExempleDemande } from "./exemple-demande";

export function Hero() {
  return (
    <section className="hero">
      <div className="ph">
        <Image className="v-photo" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="100vw" preload />
      </div>
      <div className="wrap in-hero">
        <div className="promesse">
          <h1 data-split>Toi à la vigne, ton agent au bureau.</h1>
          <p className="sub stg">
            Six personnes t’écrivent en allemand pour samedi&nbsp;? Colle leur message dans EnCave, le carnet de réservations de ta cave. La réponse est prête, tu relis et tu envoies.
          </p>
          <p className="v-acts stg"><a className="btn pri lg" href="#prix">Essayer gratuitement</a></p>
        </div>
        <ExempleDemande />
      </div>
    </section>
  );
}
