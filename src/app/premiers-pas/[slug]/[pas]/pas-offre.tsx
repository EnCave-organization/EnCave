import { listerOffres } from "@/db/offres";
import { listerModeles } from "@/db/modeles";
import type { CaveConnectee } from "@/app/acces";
import { Dictaphone } from "@/app/cave/[slug]/offres/dicter/dictaphone";
import { DUREE_PREMIERE_OFFRE, PLACES_PREMIERE_OFFRE, TITRES_PAS } from "@/domaine/inscription/choix";
import { titreOffre } from "@/domaine/offres/regles";
import { dicterPremiereOffre } from "../actions";
import { Barre } from "./barre";
import { FormulaireOffre, type ModeleAffiche } from "./formulaire-offre";

/** L'offre que le pas montre : celle de l'adresse (`?offre=`, après la dictée), sinon la première offre en service. */
export async function PasOffre({ cave, offreDemandee, dictee }: { cave: CaveConnectee; offreDemandee?: string; dictee: boolean }) {
  const [modeles, offres] = await Promise.all([listerModeles(), listerOffres(cave.id)]);
  const existante = offres.find((o) => o.id === offreDemandee) ?? offres.find((o) => !o.archiveeLe) ?? null;
  const affiches: ModeleAffiche[] = modeles.map((m) => ({ position: m.position, titre: m.titre, prixCentimes: m.prixCentimes, dureeMinutes: m.dureeMinutes, places: m.places }));
  const prix = existante?.prixCentimes;
  // La dictée revient sur cette même page, que Next garde à l'écran : la clé fait repartir les champs et le dictaphone de l'offre montrée, dans sa dernière version.
  const cle = existante ? `${existante.id}-${existante.modifieeLe.toISOString()}` : "neuve";
  return (
    <>
      <Barre pas="offre" retour={`/premiers-pas/${cave.slug}/cave`} />
      <h1 className="title-page">{TITRES_PAS.offre.titre}</h1>
      <p className="sum">{TITRES_PAS.offre.phrase}</p>
      <div className="pas-dicter">
        <Dictaphone key={cle} slug={cave.slug} action={dicterPremiereOffre.bind(null, cave.slug)} />
      </div>
      <FormulaireOffre
        key={cle}
        slug={cave.slug}
        modeles={affiches}
        dictee={dictee}
        depart={{
          offreId: existante?.id ?? "",
          version: existante?.modifieeLe.toISOString() ?? "",
          titre: existante ? titreOffre(existante) : "",
          prix: prix ? String(prix / 100).replace(".", ",") : "",
          duree: existante?.dureeMinutes ?? cave.offreDureeMinutesDefaut ?? DUREE_PREMIERE_OFFRE.defaut,
          places: existante?.personnesMax ?? PLACES_PREMIERE_OFFRE.defaut,
        }}
      />
    </>
  );
}
