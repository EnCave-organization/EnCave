import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";
import { CONDITIONS_DATE } from "@/lib/conditions";
import { EDITEUR } from "@/lib/editeur";
import { Logo } from "@/composants/logo";

/** L'identité et l'adresse de l'éditeur, en tête des deux pages légales. */
function Editeur() {
  return (
    <address className="legal-editeur">
      {EDITEUR.marque}, {EDITEUR.nom}
      <br />
      {EDITEUR.rue}
      <br />
      {EDITEUR.localite}
      <br />
      <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>
    </address>
  );
}

/** Le cadre commun de /conditions et /confidentialite : retour, titre, date, éditeur, puis les sections. */
export function PageLegale({ titre, resume, children }: { titre: string; resume: string; children: React.ReactNode }) {
  return (
    <main className="texte-legal">
      <Link className="backlink" href="/">
        <Icone icone={ChevronLeft} />
        Accueil
      </Link>
      <p className="mark"><Logo complet /></p>
      <h1 className="title-page">{titre}</h1>
      <p className="sum">{resume}</p>
      <p className="quiet">Version du {CONDITIONS_DATE}</p>
      <h2 className="ec-card-title">Qui édite EnCave</h2>
      <Editeur />
      {children}
    </main>
  );
}
