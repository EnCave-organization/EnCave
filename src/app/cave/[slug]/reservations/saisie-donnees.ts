/**
 * Ce que le formulaire de saisie (E3.1) et de modification (E3.6) reçoit du serveur :
 * les offres en service, les prochains jours ouverts de l'offre choisie et les créneaux du jour choisi.
 */
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import type { Cave } from "@/db/offres";
import { ajouterJours, dateLocale, estDateLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxDuJour, type EtatCreneau } from "@/domaine/calendrier/regles";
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
  personnesMax: number;
  options: { id: string; nom: string; prixCentimes: number }[];
  /** Par langue, ce que le message au visiteur ne pourra pas dire faute de traduction relue. */
  manques: Partial<Record<Langue, Manque[]>>;
};
export type CreneauSaisie = { heure: string; restantes: number; capacite: number; etat: EtatCreneau };
export type DonneesSaisie = { offres: OffreSaisie[]; offreId: string; date: DateLocale; jours: DateLocale[]; creneaux: CreneauSaisie[]; aujourdhui: DateLocale };

const ouvertALaCave = (e: EtatCreneau) => e !== "ferme" && e !== "bloque" && e !== "passe";

export async function donneesSaisie(cave: Cave, voulue: { offreId?: string; date?: string; exclure?: string }): Promise<DonneesSaisie> {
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
    personnesMax: o.personnesMax,
    options: o.options.map((x) => ({ id: x.id!, nom: x.nom, prixCentimes: x.prixCentimes })),
    manques: Object.fromEntries(LANGUES.map((l) => [l, manquesDans(o, l)]).filter(([, m]) => m.length)),
  });
  if (!offre) return { offres: [], offreId: "", date: aujourdhui, jours: [], creneaux: [], aujourdhui };

  const jours: DateLocale[] = [];
  if (offre.modeDisponibilite !== "sur_demande") {
    for (let d = aujourdhui, i = 0; i <= cave.horizonJours && jours.length < JOURS_PROPOSES; d = ajouterJours(d, 1), i++) {
      if (creneauxDuJour(offre, d, enService, dispo, ctx).some((c) => ouvertALaCave(c.etat) && !c.horsGrille)) jours.push(d);
    }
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
  return { offres: enService.map(versSaisie), offreId: offre.id, date, jours, creneaux, aujourdhui };
}
