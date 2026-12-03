import { Lien } from "@/composants/attente";
import { ChevronLeft, Mic } from "lucide-react";
import { Icone } from "@/composants/icones";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { caveOu404 } from "../../donnees";
import { FicheOffre } from "../fiche";

export const metadata = { title: "Nouvelle offre · EnCave" };

/** E1.1 — Créer une offre. Les valeurs de départ viennent des réglages de la cave (E1.9). */
export default async function PageNouvelleOffre({ params }: PageProps<"/cave/[slug]/offres/nouvelle">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "offres");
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
            <span className="ec-pill ec-pill--draft">Brouillon</span> <span>Cinq minutes suffisent. Tu peux aussi la dicter.</span>
          </p>
        </div>
        <div className="acts">
          <Lien className="ec-btn" href={`/cave/${slug}/offres/dicter`}>
            <Icone icone={Mic} />
            Dicter plutôt
          </Lien>
        </div>
      </div>
      <FicheOffre slug={slug} offreId={null} offre={nouvelleOffre(cave)} ageMaxEnfant={cave.ageMaxEnfant} />
    </>
  );
}
