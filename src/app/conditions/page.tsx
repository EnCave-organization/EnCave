import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";
import { ESSAI_INSCRIPTION } from "@/lib/offre-commerciale";
import { lienContact } from "../(vitrine)/liens";

export const metadata = { title: "Conditions d'utilisation · EnCave" };

/** Texte provisoire (D-099) : honnête sur son état, remplacé par Sam avec les mentions légales. */
export default function PageConditions() {
  const contact = lienContact();
  return (
    <main className="texte-legal">
      <Link className="backlink" href="/">
        <Icone icone={ChevronLeft} />
        Accueil
      </Link>
      <p className="mark">EnCave</p>
      <h1 className="title-page">Conditions d&apos;utilisation</h1>
      <p className="sum">
        Ce texte est en préparation. Tu l&apos;acceptes aujourd&apos;hui pour ouvrir ta cave ; tu devras accepter la version définitive avant qu&apos;elle s&apos;applique.
      </p>
      <h2 className="ec-card-title">Ce que tu acceptes déjà</h2>
      <ul>
        <li>EnCave gère les réservations de ta cave : dégustations, visites, événements. Tes données de cave ne sont lues que par ta cave.</li>
        <li>Tu restes responsable de ce que tu publies (offres, prix, photos, textes) et des réservations que tu confirmes.</li>
        <li>{ESSAI_INSCRIPTION}</li>
      </ul>
      {contact && (
        <p className="quiet">
          Une question avant de continuer ? <a href={contact}>Écris-nous</a>.
        </p>
      )}
    </main>
  );
}
