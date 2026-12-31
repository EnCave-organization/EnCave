import { peutPrevenir } from "../envoi";
import { ChevronLeft, Sparkles } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireDemande } from "@/db/demandes";
import { lireVisiteur } from "@/db/reservations";
import { LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { caveOu404 } from "../../donnees";
import { estDateLocale, estHeureLocale } from "@/domaine/calendrier/heure";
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
  // L'adresse d'abord : une saisie reprise a pu changer l'offre ou le jour de la demande.
  const o = texte(choix.o) ?? demande?.offreId ?? undefined;
  const d = texte(choix.d) ?? demande?.date ?? undefined;
  const h = texte(choix.h) ?? demande?.heure ?? undefined;
  const [donnees, visiteur] = await Promise.all([
    donneesSaisie(cave, { offreId: o, date: d }),
    !demande && texte(choix.v) ? lireVisiteur(cave.id, texte(choix.v)!) : Promise.resolve(null),
  ]);
  // Au téléphone, ce que l'adresse donne déjà n'est plus à choisir. Une offre archivée ou inconnue laisse tout à l'écran.
  const etape = !donnees.offres.some((x) => x.id === o) ? "tout" : d && estDateLocale(d) && h && estHeureLocale(h) ? "fait" : "quand";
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
        {/* Au téléphone, « Dicter » est déjà en haut de l'écran. */}
        <Lien className="ec-btn ec-btn--quiet nr-voix" href={`/cave/${slug}/assistant?micro=1`}>
          <Icone icone={Sparkles} />
          Le dire à l&apos;assistant
        </Lien>
      </div>
      <Saisie
        membre={cave.acces.membreId}
        reprise={texte(choix.reprise)}
        cleSoumission={crypto.randomUUID()}
        slug={slug}
        donnees={donnees}
        offreVoulue={o}
        jourVoulu={d && estDateLocale(d) ? d : undefined}
        heureVoulue={h}
        etape={etape}
        demande={demande ? {
          id: demande.id,
          nom: demande.expediteurNom,
          contact: demande.expediteurContact,
          langue: demande.langue,
          adultes: demande.adultes,
          enfants: demande.enfants,
        } : undefined}
        langueCave={LANGUE_DE_SAISIE}
        visiteur={visiteur ? { id: visiteur.id, telephone: visiteur.telephone, envoi: peutPrevenir(cave, visiteur.email), nom: visiteur.nom, langue: visiteur.langue } : undefined}
      />
    </>
  );
}
