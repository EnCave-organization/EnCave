import { CalendarDays, Inbox, List, Settings, Sparkles, Sun, Users, Wallet, Wine } from "lucide-react";
import type { Partie } from "@/domaine/connexion/regles";

export type Section = { chemin: string; libelle: string; icone: typeof Wine; partie: Partie; section?: string; compteur?: boolean };

/**
 * Les sections de l'application, dans l'ordre de la maquette (D-048).
 * Seules celles déjà développées apparaissent ; les autres arrivent avec leur epic.
 */
export const SECTIONS: Section[] = [
  { chemin: "aujourdhui", libelle: "Aujourd'hui", icone: Sun, partie: "agenda" },
  { chemin: "demandes", libelle: "Demandes", icone: Inbox, partie: "demandes", compteur: true },
  { chemin: "agenda", libelle: "Agenda", icone: CalendarDays, partie: "agenda" },
  { chemin: "reservations", libelle: "Réservations", icone: List, partie: "reservations" },
  { chemin: "offres", libelle: "Offres", icone: Wine, partie: "offres" },
  { chemin: "visiteurs", libelle: "Visiteurs", icone: Users, partie: "visiteurs" },
  { chemin: "paiements", libelle: "Paiements", icone: Wallet, partie: "paiements" },
];
/** En bas du menu (maquette : `nav.low`). */
export const BAS: Section[] = [
  { chemin: "assistant", libelle: "Assistant", icone: Sparkles, partie: "assistant" },
  { chemin: "reglages/messages", libelle: "Réglages", icone: Settings, partie: "messages", section: "reglages" },
];
/** Sur téléphone : trois onglets, puis « Plus » pour le reste (maquette : tabs). */
export const ONGLETS_TELEPHONE = 3;

