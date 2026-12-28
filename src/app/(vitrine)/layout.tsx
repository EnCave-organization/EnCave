import { Hanken_Grotesk, Young_Serif } from "next/font/google";
import { SCRIPT_AMORCE } from "./amorce";
import "./vitrine.css";

// Les deux polices de la landing, hébergées avec la page par next/font : aucun appel à Google au chargement.
// Young Serif est la police du logo (D-168) : une seule graisse, pour les grands titres seulement.
const young = Young_Serif({
  variable: "--font-young",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});
const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
  display: "swap",
});

/**
 * Le conteneur .vitrine porte tous les jetons de la landing : ils ne touchent jamais l'application.
 * Le script d'amorce lui ajoute une classe et une variable avant l'hydratation : d'où suppressHydrationWarning, sur ce seul élément.
 */
export default function LayoutVitrine({ children }: LayoutProps<"/">) {
  return (
    <div className={`vitrine ${young.variable} ${hanken.variable}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_AMORCE }} />
      {children}
    </div>
  );
}
