import type { Metadata } from "next";
import { configEnvoi } from "@/domaine/notifications/regles";
import { ESSAI_JOURS, PLACES_FONDATRICES_TOTAL, placesFondatricesRestantes } from "@/lib/offre-commerciale";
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
  const places = placesFondatricesRestantes();
  const premieres = places > 0;
  // La page est écrite au déploiement : passer les e-mails en réel redéploie, et la mention disparaît.
  const emailsEnTest = configEnvoi(process.env).mode !== "reel";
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
        <Prix premieres={premieres} emailsEnTest={emailsEnTest} />
        <Faq premieres={premieres} aucuneCave={places === PLACES_FONDATRICES_TOTAL} />
        <AppelFinal />
      </main>
      <Pied />
      {/* En dernier : le mouvement ne démarre qu'une fois la page entière hydratée (sinon GSAP change le HTML avant React). */}
      <ChargeurAnimations />
    </>
  );
}
