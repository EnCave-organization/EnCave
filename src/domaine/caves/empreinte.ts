/**
 * L'empreinte de ce qu'un formulaire de réglages montre : prise à l'affichage, comparée à l'enregistrement.
 * Si elle a changé, un autre onglet ou une autre personne a enregistré entre-temps, et l'écrire l'effacerait.
 * Une empreinte par formulaire : enregistrer les mentions ne bloque pas la page de la cave ouverte à côté.
 */
import { createHash } from "node:crypto";
import { LANGUES } from "@/domaine/offres/choix";
import type { PresentationCave } from "@/domaine/page-cave/regles";

export type MentionsEnBase = { raisonSociale: string; formeJuridique: string; adresse: string; conditionsParticulieres: string };

/** Ce que la cave enregistre d'un coup depuis le formulaire de sa page (les photos ont leurs propres actions). */
export type SaisiePresentation = Pick<PresentationCave, "langues" | "histoire" | "cepages" | "gare" | "gareMinutes" | "parkingPlaces" | "accueilCars" | "liens" | "siteWeb"> & {
  /** D-099 — Les jours où la cave reçoit (1 = lundi), proposés en créant une offre. `null` : pas dit. */
  joursOuverture: number[] | null;
};

const empreinte = (valeurs: unknown[]) => createHash("sha256").update(JSON.stringify(valeurs)).digest("hex");

export const empreinteMentions = (c: MentionsEnBase) => empreinte([c.raisonSociale, c.formeJuridique, c.adresse, c.conditionsParticulieres]);

export const empreintePresentation = (c: SaisiePresentation) =>
  empreinte([c.langues, LANGUES.map((l) => c.histoire[l] ?? ""), c.cepages, c.gare, c.gareMinutes, c.parkingPlaces, c.accueilCars, c.liens, c.siteWeb, c.joursOuverture]);

export type ReglagesMessagesEnBase = { email: string | null; telephone: string | null; signature: string; alertes: readonly string[]; bilanDuMois: boolean; lienAvisGoogle: string };

export const empreinteMessages = (c: ReglagesMessagesEnBase) =>
  empreinte([c.email ?? "", c.telephone ?? "", c.signature, [...c.alertes].sort(), c.bilanDuMois, c.lienAvisGoogle]);

export const empreinteModele = (m: { sujet: string; texte: string }) => empreinte([m.sujet, m.texte]);

/** La réponse à une demande telle que la cave la lit avant de l'envoyer. */
export const empreinteReponse = (d: { etat: string; reponse: string | null; reponseFr: string | null }) => empreinte([d.etat, d.reponse ?? "", d.reponseFr ?? ""]);

/** Le réglage a changé depuis l'affichage du formulaire : rien n'est écrit. */
export class ReglagePerime extends Error {
  constructor() {
    super("Ce réglage a changé depuis son affichage.");
  }
}
