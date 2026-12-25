/**
 * Ce que le formulaire de saisie (E3.1) et de modification (E3.6) reçoit du serveur :
 * les offres en service, les prochains jours ouverts de l'offre choisie et les créneaux du jour choisi.
 */
import type { Contexte, Disponibilites, OffreCalendrier } from "@/domaine/calendrier/regles";
import { configEnvoi, configPourCave } from "@/domaine/notifications/regles";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import type { Cave } from "@/db/offres";
import { ajouterJours, dateLocale, estDateLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxDuJour, joursOuverts, type EtatCreneau } from "@/domaine/calendrier/regles";
import type { ModeDisponibilite } from "@/domaine/calendrier/choix";
import { HORIZON_SAISIE_CAVE_JOURS } from "@/domaine/reservations/regles";
import { manquesDans, titreOffre, type Manque } from "@/domaine/offres/regles";
import { LANGUES, type Langue, type ModePrix } from "@/domaine/offres/choix";

/** Combien de jours la saisie propose d'un toucher (maquette : une semaine de jours ouverts). */
export const JOURS_PROPOSES = 7;

export type OffreSaisie = {
  id: string;
  titre: string;
  modePrix: ModePrix;
  prixCentimes: number | null;
  prixEnfantCentimes: number | null;
  surDemande: boolean;
  /** Comment l'offre se réserve : sert à ranger les offres sur devis et les événements ponctuels à part (5.6). */
  mode: ModeDisponibilite;
  personnesMin: number;
  personnesMax: number;
  options: { id: string; nom: string; prixCentimes: number }[];
  /** Par langue, ce que le message au visiteur ne pourra pas dire faute de traduction relue. */
  manques: Partial<Record<Langue, Manque[]>>;
};
export type CreneauSaisie = { heure: string; restantes: number; capacite: number; etat: EtatCreneau };
export type DonneesSaisie = {
  calendrier?: { ctx: Contexte; offres: OffreCalendrier[]; dispo: Disponibilites };
  envoiEmail?: boolean;
  offres: OffreSaisie[];
  offreId: string;
  date: DateLocale;
  /** Les sept prochains jours ouverts, en pastilles. */
  jours: DateLocale[];
  /** Les dates proposées à l’ouverture, complétées par la grille locale. */
  ouverts: DateLocale[];
  /** Le dernier jour réservable en ligne (aujourd'hui + l'horizon de la cave). La cave, elle, note jusqu'à deux ans d'avance. */
  horizon: DateLocale;
  creneaux: CreneauSaisie[];
  aujourdhui: DateLocale;
};

export async function donneesSaisie(cave: Cave, voulue: { offreId?: string; date?: string; exclure?: string }): Promise<DonneesSaisie> {
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const { offres, dispo } = await chargerCalendrier(cave.id, undefined, { exclure: voulue.exclure });
  const enService = offres.filter((o) => o.statut === "publiee" && !o.archiveeLe);
  const ctx = contexteDe(cave, maintenant);
  const horizon = ajouterJours(aujourdhui, cave.horizonJours);
  /** Sans offre ni jour demandés : la première visite qui a encore de la place, la première offre de la liste à égalité. */
  // Le délai minimum (« trop_proche ») ne vaut que pour les visiteurs : la cave note encore quelqu'un pour dans une heure.
  const premiereLibre = () => {
    for (let jour = aujourdhui; jour <= horizon; jour = ajouterJours(jour, 1)) {
      const libre = enService.find((o) => o.modeDisponibilite !== "sur_demande" && creneauxDuJour(o, jour, enService, dispo, ctx).some((c) => (c.etat === "ouvert" || c.etat === "trop_proche") && !c.horsGrille));
      if (libre) return { offre: libre, jour };
    }
  };
  const defaut = voulue.offreId || voulue.date || voulue.exclure ? undefined : premiereLibre();
  const offre = enService.find((o) => o.id === voulue.offreId) ?? (voulue.exclure ? undefined : defaut?.offre ?? enService[0]);
  const versSaisie = (o: (typeof enService)[number]): OffreSaisie => ({
    id: o.id,
    titre: titreOffre(o) || "Sans titre",
    modePrix: o.modePrix,
    prixCentimes: o.prixCentimes,
    prixEnfantCentimes: o.prixEnfantCentimes,
    surDemande: o.modeDisponibilite === "sur_demande",
    mode: o.modeDisponibilite,
    personnesMin: o.personnesMin,
    personnesMax: o.personnesMax,
    options: o.options.map((x) => ({ id: x.id!, nom: x.nom, prixCentimes: x.prixCentimes })),
    manques: Object.fromEntries(LANGUES.map((l) => [l, manquesDans(o, l)]).filter(([, m]) => m.length)),
  });
  if (!offre) return { offres: [], offreId: "", date: aujourdhui, jours: [], ouverts: [], horizon, creneaux: [], aujourdhui };

  // Les sept pastilles. Le calendrier complet se calcule localement à partir des horaires.
  const ouverts = offre.modeDisponibilite === "sur_demande" ? [] : joursOuverts(offre, enService, dispo, ctx, aujourdhui, horizon, JOURS_PROPOSES).jours;
  const jours = ouverts.slice(0, JOURS_PROPOSES);
  const date = voulue.date && estDateLocale(voulue.date) ? voulue.date : (defaut?.jour ?? jours[0] ?? aujourdhui);
  const creneaux =
    offre.modeDisponibilite === "sur_demande"
      ? []
      : creneauxDuJour(offre, date, enService, dispo, ctx)
          .filter((c) => !c.horsGrille)
          .map((c) => ({ heure: c.heure, restantes: c.restantes, capacite: c.capacite, etat: c.etat }));
  // Uniquement les places agrégées et plages utiles, sans titre ni identifiant d’agenda.
  const debut = date < aujourdhui ? date : aujourdhui;
  const dernier = ajouterJours(aujourdhui, HORIZON_SAISIE_CAVE_JOURS);
  const fin = date > dernier ? date : dernier;
  const utile = (x: {date: string}) => x.date >= debut && x.date <= fin;
  const calendrier = {
    ctx,
    offres: enService.map(({id, statut, archiveeLe, personnesMax, dureeMinutes, delaiMinHeures, modeDisponibilite}) =>
      ({id, statut, archiveeLe, personnesMax, dureeMinutes, delaiMinHeures, modeDisponibilite})),
    dispo: {
      ...dispo,
      reservations: dispo.reservations.filter(utile),
      dates: dispo.dates.filter(utile),
      blocages: dispo.blocages.filter(utile).map(b => ({...b, motif: ""})),
      fermetures: dispo.fermetures.filter(f => f.au >= debut && f.du <= fin).map(f => ({...f, motif: ""})),
      externes: dispo.externes.filter(e => dateLocale(e.fin) >= debut && dateLocale(e.debut) <= fin)
        .map(({debut, fin, journeeEntiere}) => ({debut, fin, journeeEntiere, uid: "", titre: null})),
    },
  };
  return { calendrier, envoiEmail: cave.validation === "validee" && configPourCave(configEnvoi(process.env), cave.demonstration).mode === "reel", offres: enService.map(versSaisie), offreId: offre.id, date, jours, ouverts, horizon, creneaux, aujourdhui };
}
