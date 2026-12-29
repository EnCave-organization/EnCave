import type { Metadata } from "next";
import { ESSAI_JOURS, placesFondatricesRestantes } from "@/lib/offre-commerciale";
import { urlDuSite } from "@/lib/url-site";
import { ChargeurAnimations } from "./chargeur-animations";
import { Agent } from "./sections/agent";
import { AppelFinal } from "./sections/appel-final";
import { Barre } from "./sections/barre";
import { Calcul } from "./sections/calcul";
import { Carnet } from "./sections/carnet";
import { Faq } from "./sections/faq";
import { Hero } from "./sections/hero";
import { Sprite } from "./sections/icones";
import { Pied } from "./sections/pied";
import { Prix } from "./sections/prix";

const TITRE = "EnCave · L'assistant IA des caves du Valais";
const DESCRIPTION =
  "Tu lui parles depuis la vigne : il tient ton carnet de réservations, prépare tes réponses et te dit qui vient. Tu valides. Fait à Fully, en Valais.";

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
  const premieres = placesFondatricesRestantes() > 0;
  return (
    <>
      <Sprite />
      <div className="progress" aria-hidden="true"><i></i></div>
      <Barre />
      <main id="top">
        <Hero />
        <Agent />
        <Carnet />
        <Calcul gratuit={premieres ? "trois mois" : `${ESSAI_JOURS} jours`} />
        <Prix premieres={premieres} />
        <Faq premieres={premieres} />
        <AppelFinal />
      </main>
      <Pied />
      {/* En dernier : le mouvement ne démarre qu'une fois la page entière hydratée (sinon GSAP change le HTML avant React). */}
      <ChargeurAnimations />
    </>
  );
}
