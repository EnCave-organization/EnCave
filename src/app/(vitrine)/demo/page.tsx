import type { Metadata } from "next";
import Link from "next/link";
import { BoutonOuvrir } from "../sections/bouton-ouvrir";
import { Sprite } from "../sections/icones";
import { CREDIT_MUSIQUE } from "./film";
import { LecteurFilm } from "./lecteur-film";
import { Logo } from "@/composants/logo";

const TITRE = "Voir une démo · EnCave";
const DESCRIPTION =
  "En une minute, suivez une réservation depuis le site de la cave. Puis vous collez un message en allemand et l'assistant prépare votre réponse.";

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
        <Link className="v-mark" href="/" aria-label="EnCave, accueil"><Logo /></Link>
        <BoutonOuvrir classe="pri sm" />
      </header>
      <main className="pdemo">
        <div className="wrap">
          <h1>EnCave en une minute.</h1>
          <p className="lead">Du bouton Réserver sur votre site jusqu&apos;au jour de la visite. Ce sont les vrais écrans d&apos;EnCave, avec une cave fictive.</p>
          <LecteurFilm />
          <div className="pdemo-acts">
            <BoutonOuvrir classe="pri lg" />
          </div>
          <p className="note">Cave fictive, aucune vraie réservation.</p>
          <p className="note">{CREDIT_MUSIQUE} <a className="ul" href="https://creativecommons.org/licenses/by/4.0/deed.fr">Lire la licence</a></p>
        </div>
      </main>
    </>
  );
}
