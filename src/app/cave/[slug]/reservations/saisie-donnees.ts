/**
 * Ce que le formulaire de saisie (E3.1) et de modification (E3.6) reçoit du serveur :
 * les offres en service, les prochains jours ouverts de l'offre choisie et les créneaux du jour choisi.
 */
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import type { Cave } from "@/db/offres";
import { ajouterJours, dateLocale, estDateLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxDuJour, joursOuverts, type EtatCreneau } from "@/domaine/calendrier/regles";
import type { ModeDisponibilite } from "@/domaine/calendrier/choix";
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
  personnesMax: number;
  options: { id: string; nom: string; prixCentimes: number }[];
  /** Par langue, ce que le message au visiteur ne pourra pas dire faute de traduction relue. */
  manques: Partial<Record<Langue, Manque[]>>;
};
export type CreneauSaisie = { heure: string; restantes: number; capacite: number; etat: EtatCreneau };
export type DonneesSaisie = {
  offres: OffreSaisie[];
  offreId: string;
  date: DateLocale;
  jours: DateLocale[];
  /** Le jour d'où repartir pour voir les jours suivants (5.6), ou "null" s'il n'y en a plus dans l'horizon de la cave. */
  suite: DateLocale | null;
  /** Le premier jour proposé : aujourd'hui, ou plus loin quand la cave a avancé. */
  depuis: DateLocale;
  creneaux: CreneauSaisie[];
  aujourdhui: DateLocale;
};

export async function donneesSaisie(cave: Cave, voulue: { offreId?: string; date?: string; exclure?: string; depuis?: string }): Promise<DonneesSaisie> {
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const { offres, dispo } = await chargerCalendrier(cave.id, undefined, { exclure: voulue.exclure });
  const enService = offres.filter((o) => o.statut === "publiee" && !o.archiveeLe);
  const ctx = contexteDe(cave, maintenant);
  const offre = enService.find((o) => o.id === voulue.offreId) ?? enService[0];
  const versSaisie = (o: (typeof enService)[number]): OffreSaisie => ({
    id: o.id,
    titre: titreOffre(o) || "Sans titre",
    modePrix: o.modePrix,
    prixCentimes: o.prixCentimes,
    prixEnfantCentimes: o.prixEnfantCentimes,
    surDemande: o.modeDisponibilite === "sur_demande",
    mode: o.modeDisponibilite,
    personnesMax: o.personnesMax,
    options: o.options.map((x) => ({ id: x.id!, nom: x.nom, prixCentimes: x.prixCentimes })),
    manques: Object.fromEntries(LANGUES.map((l) => [l, manquesDans(o, l)]).filter(([, m]) => m.length)),
  });
  if (!offre) return { offres: [], offreId: "", date: aujourdhui, jours: [], suite: null, depuis: aujourdhui, creneaux: [], aujourdhui };

  // Les jours proposés d'un toucher : sept jours ouverts à partir d'aujourd'hui, ou de plus loin (« Jours suivants », 5.6).
  const depuis = voulue.depuis && estDateLocale(voulue.depuis) && voulue.depuis > aujourdhui ? voulue.depuis : aujourdhui;
  let jours: DateLocale[] = [];
  let suite: DateLocale | null = null;
  if (offre.modeDisponibilite !== "sur_demande") {
    ({ jours, suite } = joursOuverts(offre, enService, dispo, ctx, depuis, ajouterJours(aujourdhui, cave.horizonJours), JOURS_PROPOSES));
  }
  const date = voulue.date && estDateLocale(voulue.date) ? voulue.date : (jours[0] ?? aujourdhui);
  if (!jours.includes(date)) jours.push(date);
  jours.sort();
  const creneaux =
    offre.modeDisponibilite === "sur_demande"
      ? []
      : creneauxDuJour(offre, date, enService, dispo, ctx)
          .filter((c) => !c.horsGrille)
          .map((c) => ({ heure: c.heure, restantes: c.restantes, capacite: c.capacite, etat: c.etat }));
  return { offres: enService.map(versSaisie), offreId: offre.id, date, jours, suite, depuis, creneaux, aujourdhui };
}
