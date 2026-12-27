import { enLigneDisponible, paiementVisible } from "@/connecteurs/paiement/prestataire";
import { Lien } from "@/composants/attente";
import { ChevronLeft, Mic } from "lucide-react";
import { Icone } from "@/composants/icones";
import { nouvelleOffre, titreOffre } from "@/domaine/offres/regles";
import { listerOffres } from "@/db/offres";
import { dateLocale } from "@/domaine/calendrier/heure";
import { caveOu404 } from "../../donnees";
import { FicheOffre } from "../fiche";

export const metadata = { title: "Nouvelle offre · EnCave" };

/** E1.1 — Créer une offre. Les valeurs de départ viennent des réglages de la cave (E1.9). */
export default async function PageNouvelleOffre({ params }: PageProps<"/cave/[slug]/offres/nouvelle">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "offres");
  const autres = (await listerOffres(cave.id)).filter((o) => !o.archiveeLe).map((o) => ({ id: o.id, titre: titreOffre(o) || "Sans titre" }));
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/offres`}>
        <Icone icone={ChevronLeft} />
        Offres
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Nouvelle offre</h1>
          <p className="sum">
            <span className="ec-pill ec-pill--draft">Non enregistrée</span> <span>Six étapes, créneaux compris.</span>
          </p>
        </div>
        <div className="acts">
          <Lien className="ec-btn dicter-offre" href={`/cave/${slug}/offres/dicter`}>
            <Icone icone={Mic} />
            Dicter plutôt
          </Lien>
        </div>
      </div>
      <FicheOffre paiementDisponible={enLigneDisponible(cave)} paiementVisible={paiementVisible(cave)} cave={{ adresse: cave.adresse, langues: cave.langues, joursOuverture: cave.joursOuverture }} slug={slug} offreId={null} offre={nouvelleOffre(cave)} ageMaxEnfant={cave.ageMaxEnfant} autres={autres} aujourdhui={dateLocale(new Date())} />
    </>
  );
}
