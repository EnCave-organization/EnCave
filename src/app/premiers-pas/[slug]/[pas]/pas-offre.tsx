import { chargerCalendrier } from "@/db/calendrier";
import { listerModeles } from "@/db/modeles";
import type { CaveConnectee } from "@/app/acces";
import { Dictaphone } from "@/app/cave/[slug]/offres/dicter/dictaphone";
import { horairesEnClair } from "@/domaine/calendrier/regles";
import { DUREE_PREMIERE_OFFRE, PLACES_PREMIERE_OFFRE, TITRES_PAS } from "@/domaine/inscription/choix";
import { aRelireAvantPublication, modePremiereOffre } from "@/domaine/inscription/premiers-pas";
import { titreOffre } from "@/domaine/offres/regles";
import { dicterPremiereOffre } from "../actions";
import { Barre } from "./barre";
import { FormulaireOffre, type ModeleAffiche } from "./formulaire-offre";

/** L'offre que le pas montre : celle de l'adresse (`?offre=`, après la dictée), sinon la première offre en service. */
export async function PasOffre({ cave, offreDemandee, dictee }: { cave: CaveConnectee; offreDemandee?: string; dictee: boolean }) {
  const [modeles, { offres, dispo }] = await Promise.all([listerModeles(), chargerCalendrier(cave.id)]);
  const existante = offres.find((o) => o.id === offreDemandee) ?? offres.find((o) => !o.archiveeLe) ?? null;
  const affiches: ModeleAffiche[] = modeles.map((m) => ({ position: m.position, titre: m.titre, prixCentimes: m.prixCentimes, dureeMinutes: m.dureeMinutes, places: m.places, reguliers: m.modeDisponibilite === "reguliers" }));
  // Seulement les heures qui seront vraiment en ligne : une offre passée « sur demande » garde les siennes en base, sans les proposer.
  const enCreneaux = existante?.statut === "brouillon" && modePremiereOffre({ ...existante, aDesDates: dispo.dates.some((d) => d.offreId === existante.id) }, undefined, existante.type) === "reguliers";
  const horaires = enCreneaux ? horairesEnClair(dispo.horaires.filter((h) => h.offreId === existante.id)) : "";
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
        horaires={horaires}
        brouillon={existante?.statut === "brouillon"}
        aRelire={existante?.statut === "brouillon" ? aRelireAvantPublication(existante, cave) : []}
        depart={{
          offreId: existante?.id ?? "",
          version: existante?.modifieeLe.toISOString() ?? "",
          titre: existante ? titreOffre(existante) : "",
          prix: prix ? String(prix / 100).replace(".", ",") : "",
          modePrix: existante?.modePrix ?? cave.offreModePrixDefaut,
          duree: existante?.dureeMinutes ?? cave.offreDureeMinutesDefaut ?? DUREE_PREMIERE_OFFRE.defaut,
          minimum: existante && existante.personnesMin !== cave.offrePersonnesMinDefaut ? existante.personnesMin : 1,
          places: existante?.personnesMax ?? PLACES_PREMIERE_OFFRE.defaut,
        }}
      />
    </>
  );
}
