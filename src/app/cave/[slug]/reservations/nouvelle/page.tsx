import { peutPrevenir } from "../envoi";
import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireDemande } from "@/db/demandes";
import { lireVisiteur } from "@/db/reservations";
import { LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { caveOu404 } from "../../donnees";
import { Saisie } from "../saisie";
import { donneesSaisie } from "../saisie-donnees";

export const metadata = { title: "Nouvelle réservation · EnCave" };

const texte = (v: unknown) => (typeof v === "string" ? v : undefined);

/** E3.1 et E3.2 — Après un appel ou une visite : trente secondes. `o`, `d`, `h` préremplissent (depuis l'agenda), `v` un visiteur connu. */
export default async function PageNouvelleReservation({ params, searchParams }: PageProps<"/cave/[slug]/reservations/nouvelle">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "gerer_reservations");
  const demande = typeof q.demande === "string" ? await lireDemande(cave.id, q.demande) : null;
  // Un lien de demande inconnu ne doit pas même réutiliser les paramètres de l’agenda.
  const choix = q.demande !== undefined && !demande ? {} : q;
  const [donnees, visiteur] = await Promise.all([
    donneesSaisie(cave, { offreId: demande?.offreId ?? texte(choix.o), date: demande?.date ?? texte(choix.d) }),
    !demande && texte(choix.v) ? lireVisiteur(cave.id, texte(choix.v)!) : Promise.resolve(null),
  ]);
  return (
    <>
      <Lien className="backlink" href={visiteur ? `/cave/${slug}/visiteurs/${visiteur.id}` : `/cave/${slug}/reservations`}>
        <Icone icone={ChevronLeft} />
        {visiteur ? visiteur.nom : "Réservations"}
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Nouvelle réservation</h1>
          <p className="sum">Après un appel ou une visite. Trente secondes.</p>
        </div>
      </div>
      <Saisie
        membre={cave.acces.membreId}
        reprise={texte(choix.reprise)}
        cleSoumission={crypto.randomUUID()}
        slug={slug}
        donnees={donnees}
        heureVoulue={demande?.heure ?? texte(choix.h)}
        demande={demande ? {
          id: demande.id,
          nom: demande.expediteurNom,
          contact: demande.expediteurContact,
          langue: demande.langue,
          adultes: demande.adultes,
          enfants: demande.enfants,
        } : undefined}
        langueCave={LANGUE_DE_SAISIE}
        visiteur={visiteur ? { id: visiteur.id, telephone: visiteur.telephone, envoi: peutPrevenir(cave.validation, visiteur.email), nom: visiteur.nom, langue: visiteur.langue } : undefined}
      />
    </>
  );
}
