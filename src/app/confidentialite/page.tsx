import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";

export const metadata = { title: "Politique de confidentialité · EnCave" };

/** Texte provisoire (D-099) : honnête sur son état, remplacé par Sam avec les mentions légales. */
export default function PageConfidentialite() {
  return (
    <main className="texte-legal">
      <Link className="backlink" href="/">
        <Icone icone={ChevronLeft} />
        Accueil
      </Link>
      <p className="mark">EnCave</p>
      <h1 className="title-page">Politique de confidentialité</h1>
      <p className="sum">
        Ce texte est en préparation. Tu l&apos;acceptes aujourd&apos;hui pour ouvrir ta cave ; tu devras accepter la version définitive avant qu&apos;elle s&apos;applique.
      </p>
      <h2 className="ec-card-title">Ce que fait EnCave, dès aujourd&apos;hui</h2>
      <ul>
        <li>Les données sont hébergées en Europe (Francfort).</li>
        <li>Chaque cave est cloisonnée : une cave ne voit jamais les offres, les réservations ni les visiteurs d&apos;une autre.</li>
        <li>Ton adresse e-mail sert à te connecter (code reçu par e-mail) et à te prévenir des réservations de ta cave.</li>
        <li>Les adresses IP ne sont gardées que sous forme d&apos;empreinte, pour limiter les abus : jamais en clair.</li>
      </ul>
    </main>
  );
}
