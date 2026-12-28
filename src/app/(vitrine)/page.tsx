import type { Metadata } from "next";
import { urlDuSite } from "@/lib/url-site";
import { ChargeurAnimations } from "./chargeur-animations";
import { AppelFinal } from "./sections/appel-final";
import { Assistant } from "./sections/assistant";
import { Barre } from "./sections/barre";
import { Comment } from "./sections/comment";
import { Demo } from "./sections/demo";
import { Faq } from "./sections/faq";
import { Fonctions } from "./sections/fonctions";
import { Fully } from "./sections/fully";
import { Hero } from "./sections/hero";
import { Sprite } from "./sections/icones";
import { Pied } from "./sections/pied";
import { Prix } from "./sections/prix";
import { Vision } from "./sections/vision";

const TITRE = "EnCave · Réservations de dégustations pour les caves du Valais";
const DESCRIPTION =
  "Dégustations, visites et événements : vos visiteurs réservent en ligne en français, en allemand et en anglais. Sans commission, fait à Fully, en Valais.";

/** metadataBase est posé ici, pour la vitrine seulement : le reste de l'application garde ses réglages. */
export const metadata: Metadata = {
  metadataBase: urlDuSite(),
  title: TITRE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_CH",
    siteName: "EnCave",
    title: TITRE,
    description: DESCRIPTION,
    images: [{ url: "/vitrine/og-encave.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

/** La landing (D-095) : une page statique, une section par composant. Le mouvement vient d'animations.tsx, chargé en dernier par le chargeur. */
export default function Accueil() {
  return (
    <>
      <Sprite />
      <div className="progress" aria-hidden="true"><i></i></div>
      <Barre />
      <main id="top">
        <Hero />
        <Fonctions />
        <Demo />
        <Comment />
        <Assistant />
        <Prix />
        <Faq />
        <Vision />
        <Fully />
        <AppelFinal />
      </main>
      <Pied />
      {/* En dernier : le mouvement ne démarre qu'une fois la page entière hydratée (sinon GSAP change le HTML avant React). */}
      <ChargeurAnimations />
    </>
  );
}
