import { Lien } from "@/composants/attente";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";
import { caveOu404 } from "../../donnees";
import { Dictaphone } from "./dictaphone";

export const metadata = { title: "Dicter une offre · EnCave" };

/**
 * Durée maximale de l'action « dicter » : deux appels à l'IA de 60 s au plus
 * (REGLAGES_DICTEE.delaiMs), deux traductions de 30 s au plus (REGLAGES_TRADUCTION.delaiMs), plus une marge. Next.js exige ici un nombre écrit tel quel.
 */
export const maxDuration = 210;

/** E1.8 — Dicter une offre par message vocal. */
export default async function PageDicter({ params }: PageProps<"/cave/[slug]/offres/dicter">) {
  const { slug } = await params;
  await caveOu404(slug, "offres");
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/offres`}>
        <Icone icone={ChevronLeft} />
        Offres
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Dicter une offre</h1>
          <p className="sum">
            Décris-la comme tu la raconterais à un client : le nom, le prix, la durée, combien de personnes. L&apos;IA
            remplit la fiche, tu relis avant de publier.
          </p>
        </div>
      </div>
      <Dictaphone slug={slug} />
    </>
  );
}
