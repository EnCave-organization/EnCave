import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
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
  const [donnees, visiteur] = await Promise.all([
    donneesSaisie(cave, { offreId: texte(q.o), date: texte(q.d) }),
    texte(q.v) ? lireVisiteur(cave.id, texte(q.v)!) : Promise.resolve(null),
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
        cleSoumission={crypto.randomUUID()}
        slug={slug}
        donnees={donnees}
        heureVoulue={texte(q.h)}
        langueCave={LANGUE_DE_SAISIE}
        visiteur={visiteur ? { id: visiteur.id, nom: visiteur.nom, langue: visiteur.langue } : undefined}
      />
    </>
  );
}
