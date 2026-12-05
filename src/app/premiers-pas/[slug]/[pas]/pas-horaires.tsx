import { redirect } from "next/navigation";
import { Lien } from "@/composants/attente";
import { chargerCalendrier } from "@/db/calendrier";
import { listerModeles } from "@/db/modeles";
import type { CaveConnectee } from "@/app/acces";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";
import { MESSAGES_PAS, TITRES_PAS } from "@/domaine/inscription/choix";
import { titreOffre } from "@/domaine/offres/regles";
import { Barre } from "./barre";
import { FormulaireHoraires } from "./formulaire-horaires";

/** Pas 3 : les jours et les heures de l'offre. Sans offre, on revient au pas 2 ; une offre sur demande n'en a pas besoin. */
export async function PasHoraires({ cave, offreDemandee, erreur }: { cave: CaveConnectee; offreDemandee?: string; erreur: boolean }) {
  const [{ offres, dispo }, modeles] = await Promise.all([chargerCalendrier(cave.id), listerModeles()]);
  const offre = offres.find((o) => o.id === offreDemandee && o.statut === "publiee") ?? offres.find((o) => o.statut === "publiee" && !o.archiveeLe);
  if (!offre) redirect(`/premiers-pas/${cave.slug}/offre`);
  if (offre.modeDisponibilite === "sur_demande") redirect(`/premiers-pas/${cave.slug}/lien`);
  // Le modèle de la même sorte (type et mode) donne les jours et les heures de départ ; sinon le premier modèle à créneaux.
  const modele = modeles.find((m) => m.type === offre.type && m.modeDisponibilite === offre.modeDisponibilite) ?? modeles.find((m) => m.modeDisponibilite === "reguliers");
  const existants = dispo.horaires.filter((h) => h.offreId === offre.id);
  const jours = existants.length ? [...new Set(existants.map((h) => h.jour))] : cave.joursOuverture?.length ? cave.joursOuverture : (modele?.joursProposes ?? []);
  const heures = existants.length ? [...new Set(existants.map((h) => h.heure))].sort() : (modele?.heuresProposees ?? []);
  return (
    <>
      <Barre pas="horaires" retour={`/premiers-pas/${cave.slug}/offre?offre=${offre.id}`} />
      <h1 className="title-page">{TITRES_PAS.horaires.titre}</h1>
      <p className="sum">
        {TITRES_PAS.horaires.phrase} <b>{titreOffre(offre)}</b>.
      </p>
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{MESSAGES_PAS.heure}</span>
        </div>
      )}
      <FormulaireHoraires slug={cave.slug} joursSemaine={JOURS_SEMAINE} offreId={offre.id} jours={jours} heures={heures} dureeMinutes={offre.dureeMinutes ?? cave.offreDureeMinutesDefaut ?? 60} places={offre.personnesMax} />
      <Lien className="ec-btn--lien pas-plus-tard" href={`/premiers-pas/${cave.slug}/lien`}>
        Plus tard
      </Lien>
    </>
  );
}
