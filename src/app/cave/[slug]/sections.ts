import { CalendarDays, Globe, Inbox, List, Settings, Sparkles, Sun, Users, Wallet, Wine } from "lucide-react";
import { paiementVisible, type CaveAPayer } from "@/connecteurs/paiement/prestataire";
import { peutAcceder, type Partie, type Role } from "@/domaine/connexion/regles";

export type Section = { chemin: string; libelle: string; icone: typeof Wine; partie: Partie; section?: string; sauf?: string; compteur?: boolean };

/**
 * Les sections de l'application, dans l'ordre de la maquette (D-048).
 * Seules celles déjà développées apparaissent ; les autres arrivent avec leur epic.
 */
const SECTIONS: Section[] = [
  { chemin: "aujourdhui", libelle: "Aujourd'hui", icone: Sun, partie: "agenda" },
  { chemin: "demandes", libelle: "Demandes", icone: Inbox, partie: "demandes", compteur: true },
  { chemin: "agenda", libelle: "Agenda", icone: CalendarDays, partie: "agenda" },
  { chemin: "reservations", libelle: "Réservations", icone: List, partie: "reservations" },
  { chemin: "offres", libelle: "Offres", icone: Wine, partie: "offres" },
  { chemin: "visiteurs", libelle: "Visiteurs", icone: Users, partie: "visiteurs" },
  { chemin: "paiements", libelle: "Paiements", icone: Wallet, partie: "paiements" },
];
/** En bas du menu (maquette : `nav.low`). */
const BAS: Section[] = [
  { chemin: "assistant", libelle: "Assistant", icone: Sparkles, partie: "assistant" },
  // Retour de Sam (28.12.2026) : comment mettre EnCave sur son site se cherchait dans un onglet des réglages.
  { chemin: "reglages/site", libelle: "Sur ton site", icone: Globe, partie: "module" },
  { chemin: "reglages/messages", libelle: "Réglages", icone: Settings, partie: "messages", section: "reglages", sauf: "reglages/site" },
];
/** Ce que cette personne voit : ce que son rôle ouvre (section 9), sans « Paiements » tant que rien ne peut y arriver. */
export function sectionsDe(cave: CaveAPayer, role: Role) {
  return {
    sections: SECTIONS.filter((s) => peutAcceder(role, s.partie) && (s.partie !== "paiements" || paiementVisible(cave))),
    bas: BAS.filter((s) => peutAcceder(role, s.partie)),
  };
}
/** Sur téléphone : trois onglets, puis « Plus » pour le reste (maquette : tabs). */
export const ONGLETS_TELEPHONE = 3;

