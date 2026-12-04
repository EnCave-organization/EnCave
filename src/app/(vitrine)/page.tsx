import type { Metadata } from "next";
import { ChargeurAnimations } from "./chargeur-animations";
import { AppelFinal } from "./sections/appel-final";
import { Assistant } from "./sections/assistant";
import { Barre } from "./sections/barre";
import { Comment } from "./sections/comment";
import { Demo } from "./sections/demo";
import { Faq } from "./sections/faq";
import { Fully } from "./sections/fully";
import { Hero } from "./sections/hero";
import { Sprite } from "./sections/icones";
import { Pied } from "./sections/pied";
import { Prix } from "./sections/prix";
import { Vision } from "./sections/vision";

export const metadata: Metadata = {
  title: "EnCave, les réservations de votre cave",
  description:
    "EnCave prend les réservations de votre cave, pour les dégustations, les visites et les événements, en français, en allemand et en anglais.",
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
        <Comment />
        <Demo />
        <Assistant />
        <Vision />
        <Prix />
        <Fully />
        <Faq />
        <AppelFinal />
      </main>
      <Pied />
      {/* En dernier : le mouvement ne démarre qu'une fois la page entière hydratée (sinon GSAP change le HTML avant React). */}
      <ChargeurAnimations />
    </>
  );
}
