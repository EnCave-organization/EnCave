import { Fraunces, Hanken_Grotesk } from "next/font/google";
import "./vitrine.css";

// Les deux polices de la landing, hébergées avec la page par next/font : aucun appel à Google au chargement.
// Fraunces suit deux axes (taille optique et douceur), comme la maquette ; l'italique ne sert qu'à la signature finale,
// donc il n'est pas préchargé.
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  display: "swap",
});
const frauncesItalique = Fraunces({
  variable: "--font-fraunces-italique",
  subsets: ["latin"],
  style: "italic",
  axes: [],
  display: "swap",
  preload: false,
});
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

/** Le conteneur .vitrine porte tous les jetons de la landing : ils ne touchent jamais l'application. */
export default function LayoutVitrine({ children }: LayoutProps<"/">) {
  return <div className={`vitrine ${fraunces.variable} ${frauncesItalique.variable} ${hanken.variable}`}>{children}</div>;
}
