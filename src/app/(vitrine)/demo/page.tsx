import type { Metadata } from "next";
import Link from "next/link";
import { LIEN_DEMO } from "../liens";
import { BoutonOuvrir } from "../sections/bouton-ouvrir";
import { Icone, Sprite } from "../sections/icones";
import { CREDIT_MUSIQUE, FILM, SCENES } from "./film";

const TITRE = "Voir une démo · EnCave";
const DESCRIPTION =
  "Une minute pour voir EnCave : le bouton Réserver sur le site de la cave, le visiteur qui réserve, la réservation qui arrive au bureau et l'assistant qui répond en allemand.";

export const metadata: Metadata = {
  title: TITRE,
  description: DESCRIPTION,
  alternates: { canonical: "/demo" },
  openGraph: { type: "video.other", locale: "fr_CH", siteName: "EnCave", title: TITRE, description: DESCRIPTION, images: [{ url: "/demo/encave-demo-paysage.jpg", width: 1280, height: 720 }] },
};

export default function PageDemo() {
  return (
    <>
      <Sprite />
      <header className="nav" role="banner">
        <Link className="v-mark" href="/" aria-label="EnCave, accueil">EnCave</Link>
        <BoutonOuvrir classe="pri sm" />
      </header>
      <main className="pdemo">
        <div className="wrap">
          <h1>EnCave en une minute.</h1>
          <p className="lead">Du bouton Réserver sur votre site jusqu&apos;au jour de la visite. Ce sont les vrais écrans d&apos;EnCave, avec une cave fictive.</p>
          <div className="pdemo-film">
            {(["paysage", "portrait"] as const).map((format) => {
              const f = FILM[format];
              return (
                <video
                  key={format}
                  className={`pdemo-${format}`}
                  controls
                  playsInline
                  preload="none"
                  poster={f.apercu}
                  width={f.largeur}
                  height={f.hauteur}
                  aria-label="Film de la démo EnCave, une minute, avec voix off"
                  aria-describedby="pdemo-scenes"
                >
                  <source src={f.video} type="video/mp4" />
                </video>
              );
            })}
          </div>
          <ol className="pdemo-scenes" id="pdemo-scenes">
            {SCENES.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <div className="pdemo-acts">
            <a className="btn lg" href={LIEN_DEMO}>Essayer vous-même<span className="bub"><Icone nom="arrow" /></span></a>
            <BoutonOuvrir classe="pri lg" />
          </div>
          <p className="note">Cave fictive, aucune vraie réservation.</p>
          <p className="note">{CREDIT_MUSIQUE} <a className="ul" href="https://creativecommons.org/licenses/by/4.0/deed.fr">Lire la licence</a></p>
        </div>
      </main>
    </>
  );
}
